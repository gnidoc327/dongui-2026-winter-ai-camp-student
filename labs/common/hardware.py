"""내 컴퓨터 사양을 보고 Ollama로 돌릴 로컬 LLM 모델을 추천합니다.

    uv run python -m common.hardware                    # 내 사양 + 추천 모델
    uv run python -m common.hardware --test             # 실제로 답을 받아 보고 GPU 사용·속도 확인
    uv run python -m common.hardware --use gemma3:1b    # 이 모델로 바꾸기 (.env 에 적고 내려받기)

GPU는 Ollama가 알아서 씁니다. 따로 설정할 것은 없습니다.
- NVIDIA 그래픽카드(Windows WSL2·Linux): 전용 메모리(VRAM)에 모델을 올려 빠르게 돌립니다.
- 맥 Apple 칩(M1 이후): 내장 GPU를 씁니다 (메모리를 CPU와 함께 씀).
- 그 밖의 내장 그래픽(Intel·AMD)은 WSL 안에서는 Ollama가 쓰지 못해 CPU로 계산합니다.
  작은 모델은 CPU로도 수업에 충분히 빠릅니다.

setup.sh 가 쓰는 옵션: --model (쓸 모델 이름만 출력: .env 에 직접 고른 값, 없으면 추천),
                      --apply (.env 에 추천 모델 적기, 직접 고른 값은 그대로), --quiet (사양·추천 화면 생략)
표준 라이브러리만 씁니다 (check.py·setup.sh 에서도 불러옴).
"""

from __future__ import annotations

import argparse
import json
import os
import platform
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path

LABS = Path(__file__).resolve().parent.parent
ENV_FILE = LABS / ".env"
OLLAMA_URL = "http://localhost:11434"
AUTO_MARK = "# 자동 추천"          # .env 에 이 표시가 붙은 OLLAMA_MODEL 은 setup.sh 가 다시 정해도 됨
OLD_MARKS = ("# setup.sh", AUTO_MARK)
DEFAULT_MODEL = "gemma3:4b"         # 수업 기준 모델 (common/llm.py 기본값과 같음)
EMBED_MODEL = "bge-m3"


@dataclass(frozen=True)
class Model:
    name: str
    size_gb: float      # 내려받는 크기
    vram_gb: float      # GPU에 다 올리려면 필요한 전용 메모리(대략)
    ram_gb: float       # CPU로 돌릴 때 필요한 메모리(대략)
    vision: bool
    desc: str


MODELS = {
    "gemma3:1b": Model("gemma3:1b", 0.8, 2.0, 2.0, False, "가장 가벼움. 한국어 OK, 이미지는 못 읽음"),
    "gemma3:4b": Model("gemma3:4b", 3.3, 5.5, 4.0, True, "수업 기준 모델. 한국어·이미지"),
    "gemma3:12b": Model("gemma3:12b", 8.1, 11.0, 14.0, True, "더 똑똑하지만 무거움"),
    "gemma3:27b": Model("gemma3:27b", 17.0, 22.0, 32.0, True, "가장 똑똑함. 그래픽카드 메모리 24GB 이상"),
}

# 4일차 챗봇에서 도구를 스스로 부르는 모델 (gemma3 는 못 부른다). 이름: 내려받는 크기(GB)
TOOL_MODELS = {"qwen3:1.7b": 1.4, "qwen3:4b": 2.5, "qwen3:8b": 5.2, "qwen3:14b": 9.3, "qwen3:30b": 19.0}


def bigger_model(gb: float, apple: bool = False) -> str | None:
    """기준 모델보다 큰 것 가운데 메모리에 들어가는 가장 큰 모델. 맥은 화면·프로그램과 메모리를 나눠 쓰므로 더 넉넉해야 한다."""
    for name in ("gemma3:27b", "gemma3:12b"):
        if gb >= (MODELS[name].ram_gb if apple and name == "gemma3:27b" else 16 if apple else MODELS[name].vram_gb):
            return name
    return None


def tool_model(spec: Spec) -> str:
    """4일차 챗봇용 모델 추천 (선택)."""
    gpu = spec.best_gpu
    gb = (gpu.vram_gb or 0) if gpu else 0
    if gpu and gpu.kind == "apple":
        gb *= 0.65   # 맥은 전체 메모리 중 이만큼만 모델 몫으로 본다
    for need, name in ((22, "qwen3:30b"), (15, "qwen3:14b"), (8, "qwen3:8b")):
        if gb >= need:
            return name
    return "qwen3:4b" if gb >= 3.5 or int(spec.ram_gb) >= 4 else "qwen3:1.7b"


@dataclass
class Gpu:
    name: str
    kind: str                 # nvidia | apple | integrated | discrete
    vram_gb: float | None = None
    usable: bool = False      # Ollama가 이 환경에서 쓸 수 있는가


@dataclass
class Spec:
    os_kind: str              # mac | wsl | linux | other
    os_label: str
    cpu: str
    cores: int
    ram_gb: float             # 실습이 쓸 수 있는 메모리 (WSL은 WSL 몫)
    host_ram_gb: float | None = None   # Windows 전체 메모리 (WSL만)
    gpus: list[Gpu] = field(default_factory=list)

    @property
    def best_gpu(self) -> Gpu | None:
        ok = [g for g in self.gpus if g.usable]
        return max(ok, key=lambda g: g.vram_gb or 0) if ok else None


@dataclass
class Advice:
    model: str
    device: str               # 화면에 보여 줄 실행 장치 설명
    reasons: list[str]
    optional: str | None = None       # 더 큰 모델을 쓸 수 있으면 그 이름
    tips: list[str] = field(default_factory=list)


# ---------------------------------------------------------------------------
# 사양 감지

def _run(cmd: list[str], timeout: float = 10) -> str:
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        return r.stdout if r.returncode == 0 else ""
    except (OSError, subprocess.SubprocessError):
        return ""


def _os_kind() -> tuple[str, str]:
    sysname = platform.system()
    if sysname == "Darwin":
        chip = "Apple 칩" if platform.machine() == "arm64" else "Intel 칩"
        return "mac", f"macOS {platform.mac_ver()[0]} ({chip})"
    if sysname == "Linux":
        distro = "Linux"
        try:
            for line in Path("/etc/os-release").read_text().splitlines():
                if line.startswith("PRETTY_NAME="):
                    distro = line.split("=", 1)[1].strip('"')
        except OSError:
            pass
        rel = platform.release().lower()
        if "microsoft" in rel or "wsl" in rel:
            return "wsl", f"Windows (WSL2 · {distro})"
        return "linux", distro
    return "other", sysname


def _cpu() -> tuple[str, int]:
    cores = os.cpu_count() or 0
    name = ""
    if platform.system() == "Darwin":
        name = _run(["sysctl", "-n", "machdep.cpu.brand_string"]).strip()
    else:
        try:
            for line in Path("/proc/cpuinfo").read_text().splitlines():
                if line.lower().startswith("model name"):
                    name = line.split(":", 1)[1].strip()
                    break
        except OSError:
            pass
    name = re.sub(r"\s+", " ", re.sub(r"\((R|TM)\)|CPU|Processor|\d+-Core", "", name, flags=re.I)).strip()
    return name or platform.machine(), cores


def _ram_gb() -> float:
    if platform.system() == "Darwin":
        out = _run(["sysctl", "-n", "hw.memsize"]).strip()
        return int(out) / 1024**3 if out.isdigit() else 0.0
    try:
        for line in Path("/proc/meminfo").read_text().splitlines():
            if line.startswith("MemTotal:"):
                return int(line.split()[1]) / 1024**2
    except OSError:
        pass
    return 0.0


def _powershell(script: str) -> str:
    """WSL 에서 Windows 쪽 정보를 읽는다. Windows 연동이 꺼져 있으면 빈 문자열."""
    ps = shutil.which("powershell.exe") or "/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe"
    if not Path(ps).exists() and not shutil.which(ps):
        return ""
    return _run([ps, "-NoProfile", "-NonInteractive", "-Command", script], timeout=20).replace("\r", "")


def _nvidia() -> list[Gpu]:
    smi = shutil.which("nvidia-smi") or ("/usr/lib/wsl/lib/nvidia-smi" if Path("/usr/lib/wsl/lib/nvidia-smi").exists() else "")
    if not smi:
        return []
    out = _run([smi, "--query-gpu=name,memory.total", "--format=csv,noheader,nounits"])
    gpus = []
    for line in out.splitlines():
        parts = [p.strip() for p in line.split(",")]
        if len(parts) >= 2 and parts[1].replace(".", "").isdigit():
            gpus.append(Gpu(parts[0], "nvidia", round(float(parts[1]) / 1024, 1), usable=True))
    return gpus


def _classify(name: str) -> str:
    n = name.lower()
    if "nvidia" in n or "geforce" in n or "quadro" in n or "rtx" in n:
        return "nvidia"
    if re.search(r"radeon\s*(rx|pro)|arc\s*a\d", n):
        return "discrete"
    return "integrated"


def detect() -> Spec:
    os_kind, os_label = _os_kind()
    cpu, cores = _cpu()
    spec = Spec(os_kind, os_label, cpu, cores, round(_ram_gb(), 1))

    if os_kind == "mac":
        if platform.machine() == "arm64":
            spec.gpus.append(Gpu("Apple 칩 내장 GPU", "apple", spec.ram_gb, usable=True))
        return spec

    nv = _nvidia()
    spec.gpus.extend(nv)
    if os_kind == "wsl":
        out = _powershell(
            "$m=(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory; Write-Output \"RAM=$m\"; "
            "Get-CimInstance Win32_VideoController | ForEach-Object { Write-Output (\"GPU=\" + $_.Name) }")
        for line in out.splitlines():
            if line.startswith("RAM=") and line[4:].strip().isdigit():
                spec.host_ram_gb = round(int(line[4:]) / 1024**3, 1)
            elif line.startswith("GPU="):
                name = line[4:].strip()
                kind = _classify(name)
                if not name or "basic" in name.lower() or "virtual" in name.lower() or "parsec" in name.lower():
                    continue
                if kind == "nvidia" and nv:
                    continue  # nvidia-smi 로 이미 잡음 (메모리 정보가 더 정확)
                # NVIDIA인데 nvidia-smi 가 안 보이면 드라이버 문제 → 쓸 수 없음으로 표시
                spec.gpus.append(Gpu(name, kind, None, usable=False))
    return spec


# ---------------------------------------------------------------------------
# 추천

def recommend(spec: Spec) -> Advice:
    base, small = MODELS["gemma3:4b"], MODELS["gemma3:1b"]
    gpu = spec.best_gpu
    ram = spec.ram_gb
    tips: list[str] = []

    if spec.os_kind == "mac":
        if ram < 8:
            return Advice(small.name, "Apple 칩 내장 GPU",
                          [f"메모리 {ram:.0f}GB라 기준 모델(gemma3:4b)을 돌리면 다른 프로그램까지 느려집니다"],
                          tips=["이미지 실습은 Gemini 키로 합니다 (gemma3:1b는 이미지를 못 읽음)"])
        return Advice(base.name, "Apple 칩 내장 GPU",
                      [f"메모리 {ram:.0f}GB, Apple 칩 GPU가 바로 쓰입니다"],
                      optional=bigger_model(ram, apple=True))

    if gpu and gpu.kind == "nvidia":
        v = gpu.vram_gb or 0
        if v >= base.vram_gb:
            return Advice(base.name, f"GPU ({gpu.name}, 전용 메모리 {v:g}GB)",
                          [f"그래픽카드 메모리 {v:g}GB에 모델(약 {base.size_gb}GB)이 다 올라가 빠릅니다"],
                          optional=bigger_model(v))
        if v >= 3.5 and ram >= 4:
            return Advice(base.name, f"GPU 일부 + CPU ({gpu.name}, 전용 메모리 {v:g}GB)",
                          [f"그래픽카드 메모리 {v:g}GB에 모델 대부분이 올라가고 나머지는 CPU가 계산합니다"])
        # 그래픽카드 메모리가 작으면 CPU 기준으로 판단 (아래)

    reason_dev = "CPU"
    if any(g.kind in ("integrated", "discrete") for g in spec.gpus) and not gpu:
        names = ", ".join(g.name for g in spec.gpus if not g.usable)
        tips.append(f"그래픽({names})은 WSL 안의 Ollama가 쓰지 못해 CPU로 계산합니다. 수업 모델은 CPU로도 충분합니다")
    if any(g.kind == "nvidia" and not g.usable for g in spec.gpus):
        tips.append("NVIDIA 그래픽카드가 있는데 WSL에서 안 보입니다 → Windows에서 NVIDIA 드라이버를 최신으로 업데이트한 뒤 "
                    "PowerShell에서 `wsl --shutdown`, Ubuntu 다시 열기")

    host = f"컴퓨터 전체 {spec.host_ram_gb:.0f}GB 중 WSL 몫 " if spec.host_ram_gb else ""
    if int(ram) < 4:   # setup.sh 예전 기준과 같음 (8GB 노트북의 WSL 몫 ≈ 3.8GB)
        if spec.os_kind == "wsl" and (spec.host_ram_gb or 0) >= 8:
            tips.append("세팅 가이드의 'WSL 메모리 늘리기'(memory=6GB)를 하면 gemma3:4b를 쓸 수 있습니다")
        tips.append("이미지 실습은 Gemini 키로 합니다 (gemma3:1b는 이미지를 못 읽음)")
        return Advice(small.name, reason_dev,
                      [f"실습에 쓸 수 있는 메모리가 {host}{ram:.1f}GB라 기준 모델(4GB 필요)은 무겁습니다"], tips=tips)
    why = [f"실습에 쓸 수 있는 메모리 {host}{ram:.1f}GB로 기준 모델이 돌아갑니다"]
    if spec.cores and spec.cores <= 4:
        why.append(f"CPU 코어가 {spec.cores}개라 답이 느릴 수 있습니다. `--test`로 속도를 확인해 보세요")
    return Advice(base.name, reason_dev, why, tips=tips)


# ---------------------------------------------------------------------------
# .env, Ollama

def current_setting() -> tuple[str, bool]:
    """(.env 의 OLLAMA_MODEL 값, 직접 정한 값인지). 값이 없으면 ("", False)."""
    if not ENV_FILE.is_file():
        return "", False
    for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        if line.strip().startswith("OLLAMA_MODEL="):
            raw = line.split("=", 1)[1]
            value = raw.split(" #", 1)[0].strip().strip('"').strip("'")
            auto = any(m in raw for m in OLD_MARKS)
            return value, bool(value) and not auto
    return "", False


def write_setting(model: str, manual: bool) -> None:
    """OLLAMA_MODEL 을 .env 에 적는다. 기준 모델을 자동으로 고르면 빈 값(=기본)으로 둔다."""
    if not ENV_FILE.is_file():
        example = LABS / ".env.example"
        ENV_FILE.write_text(example.read_text(encoding="utf-8") if example.is_file() else "", encoding="utf-8")
    if manual:
        line = f"OLLAMA_MODEL={model}"
    elif model == DEFAULT_MODEL:
        line = "OLLAMA_MODEL="
    else:
        line = f"OLLAMA_MODEL={model} {AUTO_MARK}"
    lines = ENV_FILE.read_text(encoding="utf-8").splitlines()
    for i, l in enumerate(lines):
        if l.strip().startswith("OLLAMA_MODEL="):
            lines[i] = line
            break
    else:
        lines.append(line)
    ENV_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")


def _http(path: str, payload: dict | None = None, timeout: float = 5) -> dict:
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(OLLAMA_URL + path, data=data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())


def installed_models() -> list[str] | None:
    try:
        return [m.get("name", "") for m in _http("/api/tags").get("models", [])]
    except (urllib.error.URLError, OSError, ValueError):
        return None


def processor(model: str) -> str:
    """지금 메모리에 올라간 모델이 GPU·CPU 중 어디서 도는지 (ollama ps 의 PROCESSOR 와 같은 계산)."""
    try:
        for m in _http("/api/ps").get("models", []):
            if m.get("name") == model or m.get("model") == model:
                size, vram = m.get("size") or 0, m.get("size_vram") or 0
                if not size:
                    return "?"
                pct = round(vram / size * 100)
                return "GPU 100%" if pct >= 100 else "CPU 100%" if pct <= 0 else f"GPU {pct}% + CPU {100 - pct}%"
    except (urllib.error.URLError, OSError, ValueError):
        pass
    return "?"


def speed_test(model: str) -> dict:
    """짧은 답을 받아 속도(초당 토큰)와 실행 장치를 잰다. 첫 실행은 모델을 올리느라 더 걸린다."""
    res = _http("/api/generate", {
        "model": model, "stream": False,
        "prompt": "공장 전력 데이터를 분석할 때 먼저 볼 것을 한 문장으로 알려 줘. 한국어로.",
        "options": {"num_predict": 48},
    }, timeout=300)
    n, dur = res.get("eval_count") or 0, (res.get("eval_duration") or 0) / 1e9
    return {
        "tok_s": n / dur if dur else 0.0,
        "load_s": (res.get("load_duration") or 0) / 1e9,
        "text": (res.get("response") or "").strip().replace("\n", " "),
        "processor": processor(model),
    }


def pull_http(model: str) -> bool:
    """ollama 명령 없이 서버 API 로 모델을 받는다 (진행률을 10% 단위로 표시)."""
    req = urllib.request.Request(OLLAMA_URL + "/api/pull", data=json.dumps({"model": model}).encode(),
                                 headers={"Content-Type": "application/json"})
    last = -10
    try:
        with urllib.request.urlopen(req, timeout=3600) as r:
            for line in r:
                ev = json.loads(line.decode() or "{}")
                if ev.get("error"):
                    print("  실패:", ev["error"])
                    return False
                if ev.get("total") and ev.get("completed"):
                    pct = int(ev["completed"] / ev["total"] * 100)
                    if pct >= last + 10:
                        print(f"  {pct}%", flush=True)
                        last = pct
                if ev.get("status") == "success":
                    print("  완료")
                    return True
    except (urllib.error.URLError, OSError, ValueError) as e:
        print("  실패:", e)
    return False


SLOW_TOK_S = 4.0   # 이보다 느리면 수업 중 답을 기다리기 답답함 → 한 단계 작은 모델 권장


def smaller(model: str) -> str | None:
    order = list(MODELS)
    return order[order.index(model) - 1] if model in order and order.index(model) > 0 else None


# ---------------------------------------------------------------------------
# 화면

def print_report(spec: Spec, adv: Advice) -> None:
    print("== 내 컴퓨터 사양 ==")
    print(f"  운영체제  {spec.os_label}")
    print(f"  CPU       {spec.cpu} ({spec.cores}코어)")
    if spec.os_kind == "wsl" and spec.host_ram_gb:
        print(f"  메모리    컴퓨터 전체 {spec.host_ram_gb:.0f}GB 중 WSL이 쓰는 몫 {spec.ram_gb:.1f}GB")
    else:
        print(f"  메모리    {spec.ram_gb:.1f}GB")
    if not spec.gpus:
        print("  그래픽    (찾지 못함) → CPU로 계산")
    for i, g in enumerate(spec.gpus):
        head = "  그래픽    " if i == 0 else "            "
        vram = f", 전용 메모리 {g.vram_gb:g}GB" if g.vram_gb and g.kind != "apple" else ""
        use = "로컬 LLM에 씀" if g.usable else "로컬 LLM에는 안 씀"
        label = {"nvidia": "NVIDIA", "apple": "통합 메모리", "integrated": "내장", "discrete": "외장"}[g.kind]
        print(f"{head}{g.name} ({label}{vram}) ← {use}")

    m = MODELS[adv.model]
    print("\n== 추천 모델 ==")
    print(f"  ✅ {m.name}  ({m.desc}, 내려받기 약 {m.size_gb}GB)")
    print(f"     실행 장치: {adv.device}")
    for r in adv.reasons:
        print(f"     이유: {r}")
    if adv.optional:
        o = MODELS[adv.optional]
        print(f"  ➕ 여유가 있어 {o.name}도 쓸 수 있습니다 ({o.desc}, 약 {o.size_gb}GB, 선택)")
        print(f"     바꾸려면: uv run python -m common.hardware --use {o.name}")
        print("     수업 자료의 답과 숫자는 gemma3:4b로 잰 것이라, 먼저 4b로 해 본 뒤 바꿔 견줘 보세요")
    print(f"  임베딩(3일차 RAG): {EMBED_MODEL} (약 1.2GB, 모든 컴퓨터 공통)")
    t = tool_model(spec)
    print(f"  4일차 챗봇(선택): {t} (약 {TOOL_MODELS[t]}GB, 도구를 스스로 부르는 모델) → ollama pull {t}")
    for t in adv.tips:
        print(f"  💡 {t}")

    value, manual = current_setting()
    if manual and value != adv.model:
        print(f"\n  지금 .env 설정: OLLAMA_MODEL={value} (직접 정한 값이라 그대로 씁니다)")


def print_test(model: str) -> None:
    print(f"\n== 실제로 답 받아 보기 ({model}) ==")
    names = installed_models()
    if names is None:
        print("  Ollama 서버가 응답하지 않습니다 → 터미널에서 `sudo systemctl start ollama` (macOS는 Ollama 앱 실행) 후 다시")
        return
    if model not in names and f"{model}:latest" not in names:
        print(f"  {model}이(가) 아직 없습니다 → `ollama pull {model}` 또는 `uv run python -m common.hardware --use {model}`")
        return
    try:
        r = speed_test(model)
    except (urllib.error.URLError, OSError, ValueError) as e:
        print(f"  실패: {e}")
        return
    print(f"  답: \"{r['text'][:60]}\"")
    print(f"  실행 장치: {r['processor']} · 속도 초당 {r['tok_s']:.1f}토큰 · 모델 올리기 {r['load_s']:.1f}초")
    if r["tok_s"] and r["tok_s"] < SLOW_TOK_S and smaller(model):
        s = smaller(model)
        print(f"  💡 느린 편입니다. 더 가벼운 {s}로 바꾸려면: uv run python -m common.hardware --use {s}")
    elif r["tok_s"]:
        print("  ✅ 수업에 충분한 속도입니다")


def use_model(model: str) -> int:
    if model not in MODELS:
        print(f"{model}은(는) 이 과정에서 고를 수 있는 모델이 아닙니다: {', '.join(MODELS)}")
        return 1
    write_setting(model, manual=True)
    print(f"labs/.env 에 OLLAMA_MODEL={model} 을 적었습니다. 노트북은 커널을 다시 시작하면 반영됩니다.")
    if not MODELS[model].vision:
        print("  (이 모델은 이미지를 못 읽습니다. 이미지 실습은 Gemini 키로 합니다)")
    names = installed_models()
    if names is not None and model not in names:
        print(f"{model} 내려받는 중 (약 {MODELS[model].size_gb}GB)...")
        if shutil.which("ollama"):
            return subprocess.call(["ollama", "pull", model])
        return 0 if pull_http(model) else 1   # 명령은 없지만 서버(다른 WSL Ubuntu 등)는 켜져 있음
    if names is None:
        print(f"Ollama가 꺼져 있습니다. 켠 뒤 `ollama pull {model}`")
    return 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="내 컴퓨터 사양을 보고 로컬 LLM 모델을 추천합니다")
    ap.add_argument("--test", action="store_true", help="실제로 답을 받아 보고 GPU 사용·속도 확인")
    ap.add_argument("--use", metavar="모델", help="이 모델로 바꾸기 (.env 에 적고 내려받기)")
    ap.add_argument("--model", action="store_true", help="(setup.sh용) 쓸 모델 이름만 출력 (직접 고른 값 > 추천)")
    ap.add_argument("--quiet", action="store_true", help="(setup.sh용) 사양·추천 화면 생략")
    ap.add_argument("--apply", action="store_true", help="(setup.sh용) .env 에 추천 모델 적기, 직접 고른 값은 그대로")
    ap.add_argument("--json", action="store_true", help="사양·추천을 JSON으로")
    a = ap.parse_args(argv)

    if a.use:
        return use_model(a.use.strip())
    spec = detect()
    adv = recommend(spec)
    value, manual = current_setting()
    if a.model:
        print(value if manual else adv.model)
        return 0
    if a.json:
        print(json.dumps({"spec": spec.__dict__ | {"gpus": [g.__dict__ for g in spec.gpus]},
                          "advice": adv.__dict__}, ensure_ascii=False, indent=2, default=str))
        return 0
    if not a.quiet:
        print_report(spec, adv)
    if a.apply:
        if manual:
            print(f"\n  .env 의 OLLAMA_MODEL={value} 은 직접 정한 값이라 바꾸지 않습니다")
        else:
            write_setting(adv.model, manual=False)
    if a.test:
        print_test(value if manual else adv.model)
    return 0


if __name__ == "__main__":
    sys.exit(main())
