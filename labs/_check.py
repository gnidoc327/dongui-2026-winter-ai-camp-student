"""동의대 동계 AI 교육 — 개발환경 점검 (실제 점검 코드).

직접 실행하지 않습니다. check.py가 Python 버전을 먼저 확인한 뒤 이 파일을 불러옵니다.
    uv run check.py            # 전체 점검 (Ollama 응답 테스트 포함)
    uv run check.py --quick    # Ollama 응답 테스트 생략

Windows는 반드시 WSL(Ubuntu) 터미널에서 실행합니다.
결과 맨 아래 "요약" 줄을 과정 슬랙 채널에 붙여 넣으세요.
"""

from __future__ import annotations

import argparse
import importlib
import json
import os
import platform
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
GUIDE = "../guides/setup-guide.md"  # labs 폴더 기준

MIN_PYTHON = (3, 11)
MIN_DISK_GB = 20
OLLAMA_URL = "http://localhost:11434"
MIN_NODE = 20
MIN_UV = (0, 5, 0)  # uv.lock 형식 호환
CODESPACES = bool(os.environ.get("CODESPACES"))   # 브라우저로 하는 실습. 로컬 모델과 Kiro IDE 없이 한다
MCP_SERVERS = ["aws-knowledge"] if CODESPACES else ["aws-knowledge", "playwright"]  # kiro-setup-guide.md 6단계에서 등록
KIRO_LOGIN = "`bash ~/dongui-2026-winter-ai-camp-student/labs/kiro-login.sh`"

# 로컬 모델 추천은 common/hardware.py (GPU·메모리 기준, setup.sh 와 같음)

PACKAGES = [
    ("numpy", "numpy"),
    ("pandas", "pandas"),
    ("pyarrow", "pyarrow"),
    ("matplotlib", "matplotlib"),
    ("scikit-learn", "sklearn"),
    ("gradio", "gradio"),
    ("koreanize-matplotlib", "koreanize_matplotlib"),
    ("psycopg", "psycopg"),
    ("pgvector", "pgvector"),
    ("boto3", "boto3"),
    ("pip", "pip"),
    ("openai", "openai"),
    ("pillow", "PIL"),
    ("torch", "torch"),
    ("torchvision", "torchvision"),
    ("jupyterlab", "jupyterlab"),
    ("ipykernel", "ipykernel"),
]

# 실습 데이터: 수업용은 `uv run python tools/generate_power.py`로 만들고, 데이톤 실제 데이터는 선택
DATA_ITEMS = [
    ("수업용 전력 1시간", HERE / "data" / "power" / "power_1h.parquet"),
    ("수업용 전력 1분", HERE / "data" / "power" / "power_1min.parquet"),
    ("수업용 이상 구간 정답", HERE / "data" / "power" / "anomalies.csv"),
    ("수업용 생산량", HERE / "data" / "power" / "production_daily.csv"),
]
DATA_OPTIONAL = [
    ("데이톤 실제 데이터 1시간 (선택)", HERE / "data" / "power_daton" / "power_1h.parquet"),
]

OK, WARN, FAIL = "OK", "주의", "실패"
_COLOR = {OK: "\033[32m", WARN: "\033[33m", FAIL: "\033[31m"}
_RESET = "\033[0m"
USE_COLOR = sys.stdout.isatty() and os.environ.get("NO_COLOR") is None


class Report:
    def __init__(self) -> None:
        self.cp_status: dict[str, str] = {}
        self.current = ""

    def section(self, cp: str, title: str) -> None:
        self.current = cp
        self.cp_status.setdefault(cp, OK)
        print(f"\n== {cp} {title} ==")

    def item(self, status: str, name: str, detail: str = "", fix: str = "") -> None:
        label = f"[{status}]"
        if USE_COLOR:
            label = f"{_COLOR[status]}{label}{_RESET}"
        line = f"  {label} {name}"
        if detail:
            line += f" — {detail}"
        print(line)
        if fix and status != OK:
            print(f"         → {fix}")
        rank = {OK: 0, WARN: 1, FAIL: 2}
        if rank[status] > rank[self.cp_status[self.current]]:
            self.cp_status[self.current] = status


def run(cmd: list[str], timeout: int = 20) -> tuple[int, str]:
    """명령을 실행해 (종료 코드, 출력)을 돌려준다. 명령이 없으면 (-1, '')."""
    if shutil.which(cmd[0]) is None:
        return -1, ""
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        return p.returncode, (p.stdout + p.stderr).strip()
    except subprocess.TimeoutExpired:
        return -2, "시간 초과"
    except OSError as e:
        return -3, str(e)


def smart_app_control() -> int | None:
    """Windows 스마트 앱 컨트롤 상태(0 꺼짐, 1 켜짐, 2 평가). WSL에서 Windows 설정 값을 읽는다. 못 읽으면 None."""
    for exe in ("reg.exe", "/mnt/c/Windows/System32/reg.exe"):
        code, out = run([exe, "query", r"HKLM\SYSTEM\CurrentControlSet\Control\CI\Policy",
                         "/v", "VerifiedAndReputablePolicyState"], timeout=10)
        if code == 0:
            for word in out.split():
                if word.lower().startswith("0x"):
                    try:
                        return int(word, 16)
                    except ValueError:
                        return None
            return None
    return None


def kiro_windows_terminal() -> str | None:
    """Windows Kiro IDE의 터미널 기본값(예: 'Ubuntu-24.04 (WSL)'). 설정 파일이 없으면 None, 값이 없으면 ''."""
    for p in Path("/mnt/c/Users").glob("*/AppData/Roaming/Kiro/User/settings.json"):
        try:
            text = p.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        key = '"terminal.integrated.defaultProfile.windows"'
        if key not in text:
            return ""
        rest = text.split(key, 1)[1].split(":", 1)[-1].strip()
        return rest.split('"')[1] if rest.startswith('"') and rest.count('"') >= 2 else ""
    return None


def parse_version(text: str) -> tuple[int, ...] | None:
    """'0.8.4' 같은 문자열을 (0, 8, 4)로. 실패하면 None."""
    try:
        return tuple(int(x) for x in text.strip().lstrip("v").split(".")[:3])
    except ValueError:
        return None


def first_line(text: str) -> str:
    return text.splitlines()[0].strip() if text else ""


def http_json(url: str, payload: dict | None = None, timeout: int = 5) -> dict:
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())


# ---------------------------------------------------------------- 시스템 정보

def detect_os() -> str:
    """'mac' / 'wsl2' / 'wsl1' / 'linux' / 'windows'"""
    if sys.platform == "darwin":
        return "mac"
    if sys.platform.startswith("win"):
        return "windows"
    try:
        ver = Path("/proc/version").read_text().lower()
    except OSError:
        ver = ""
    if "microsoft" in ver:
        # setup.sh와 같은 기준: 커널을 업데이트하지 않은 WSL2는 이름에 "WSL2"가 없고 "microsoft-standard"만 있다
        return "wsl2" if ("wsl2" in ver or "microsoft-standard" in ver) else "wsl1"
    return "linux"


def total_ram_gb() -> float | None:
    try:
        if sys.platform == "darwin":
            out = subprocess.run(["sysctl", "-n", "hw.memsize"], capture_output=True, text=True).stdout
            return int(out.strip()) / 1024**3
        for line in Path("/proc/meminfo").read_text().splitlines():
            if line.startswith("MemTotal:"):
                return int(line.split()[1]) / 1024**2
    except (OSError, ValueError):
        pass
    return None


def windows_host_ram_gb() -> float | None:
    """WSL에서 Windows 전체 메모리(GB)를 구한다. 실패하면 None."""
    code, out = run(["powershell.exe", "-NoProfile", "-Command",
                     "(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory"], timeout=15)
    try:
        return int(out.strip().splitlines()[-1]) / 1024**3 if code == 0 else None
    except (ValueError, IndexError):
        return None


def os_release() -> dict[str, str]:
    info: dict[str, str] = {}
    try:
        for line in Path("/etc/os-release").read_text().splitlines():
            if "=" in line:
                k, v = line.split("=", 1)
                info[k] = v.strip('"')
    except OSError:
        pass
    return info


# ---------------------------------------------------------------- 점검 단계

def check_cp1(rep: Report) -> tuple[str, float | None]:
    rep.section("1단계", "기본 환경 (OS·셸·메모리·저장 공간)")
    kind = detect_os()

    if kind == "windows":
        build = sys.getwindowsversion().build
        if build < 19041:   # wsl --install 은 빌드 19041(2004)부터 된다
            rep.item(FAIL, "운영체제", f"Windows에서 직접 실행했습니다 (빌드 {build})",
                     "이 Windows에서는 `wsl --install`이 안 됩니다. setup-guide.md 'Windows 버전이 낮을 때'를 보세요")
        else:
            rep.item(FAIL, "운영체제", "Windows에서 직접 실행했습니다",
                     "시작 메뉴에서 Ubuntu 24.04(수업용 Ubuntu)를 열고 그 안에서 실행하세요 (가이드 1단계)")
    elif kind == "wsl1":
        rep.item(FAIL, "운영체제", "WSL 1입니다",
                 "PowerShell(관리자)에서 `wsl --set-version Ubuntu-24.04 2` 실행 (이름이 다르면 `wsl -l -v`로 확인, 가이드 1단계)")
    elif kind == "wsl2":
        rel = os_release()
        name = rel.get("PRETTY_NAME", "Linux")
        try:
            major = int(rel.get("VERSION_ID", "0").split(".")[0])
        except ValueError:
            major = 0
        if rel.get("ID") == "ubuntu" and major < 22:
            rep.item(FAIL, "운영체제", f"WSL2 · {name}",
                     "Kiro CLI는 Ubuntu 22.04 이상이 필요합니다. `wsl --install -d Ubuntu-24.04` (가이드 1단계)")
        else:
            rep.item(OK, "운영체제", f"WSL2 · {name}")
    elif kind == "mac":
        rep.item(OK, "운영체제", f"macOS {platform.mac_ver()[0]} ({platform.machine()})")
    elif CODESPACES:
        rep.item(OK, "운영체제", "내 실습 서버 (Ubuntu)" if Path("/opt/dongui").is_dir() else "GitHub Codespaces")
    else:
        rep.item(WARN, "운영체제", f"Linux {platform.release()}", "수업은 Windows(WSL2)·macOS 기준입니다")

    if kind not in ("mac", "windows"):
        libc, ver = platform.libc_ver()
        if libc == "glibc" and ver:
            parts = tuple(int(x) for x in ver.split(".")[:2])
            if parts < (2, 34):
                rep.item(FAIL, "glibc", ver, "Kiro CLI는 glibc 2.34 이상(Ubuntu 22.04 이상)이 필요합니다")
            else:
                rep.item(OK, "glibc", ver)

    ram = total_ram_gb()
    host_ram = windows_host_ram_gb() if kind == "wsl2" else None
    if ram is None:
        rep.item(WARN, "메모리", "확인하지 못했습니다")
    else:
        detail = f"{ram:.1f}GB 사용 가능"
        if host_ram:
            detail += f" (노트북 전체 {host_ram:.0f}GB 중 WSL 몫)"
        base = host_ram or ram
        if base < 7.5:
            rep.item(WARN, "메모리", detail, "메모리가 작습니다. 작은 모델(gemma3:1b)을 쓰고 브라우저 탭을 줄이세요")
        else:
            rep.item(OK, "메모리", detail)

    shell = os.environ.get("SHELL", "")
    if kind in ("mac", "wsl2"):
        if shell.endswith("zsh"):
            rep.item(OK, "셸", shell)
        else:
            rep.item(WARN, "셸", shell or "확인 불가", "터미널 설정 가이드 1~2단계(zsh, Oh My Zsh)")
        omz = Path.home() / ".oh-my-zsh"
        rep.item(OK if omz.is_dir() else WARN, "Oh My Zsh", "설치됨" if omz.is_dir() else "없음",
                 "터미널 설정 가이드 2단계")
        code, out = run(["brew", "--version"])
        if code == 0:
            rep.item(OK, "Homebrew", first_line(out))
        else:
            rep.item(WARN, "Homebrew", "없음", "터미널 설정 가이드 3단계 (설치했다면 경로 설정 후 터미널 다시 열기)")

    free_gb = shutil.disk_usage(HERE).free / 1024**3
    c_gb = shutil.disk_usage("/mnt/c").free / 1024**3 if kind == "wsl2" and Path("/mnt/c/Windows").exists() else None
    if c_gb is not None and free_gb >= MIN_DISK_GB:   # Ubuntu 안에서 보이는 값은 가상 디스크(최대 1TB)라 실제 드라이브를 본다
        if c_gb < MIN_DISK_GB:
            rep.item(WARN, "저장 공간", f"C: 드라이브에 {c_gb:.0f}GB 남음",
                     f"C:를 비우거나(권장 {MIN_DISK_GB}GB) setup-guide.md '다른 드라이브에 설치하기'. 이미 다른 드라이브에 설치했으면 괜찮습니다")
        else:
            rep.item(OK, "저장 공간", f"C: 드라이브에 {c_gb:.0f}GB 남음")
    elif free_gb < 5:
        rep.item(FAIL, "저장 공간", f"남은 공간 {free_gb:.0f}GB", "5GB 이상 비워 두세요 (Docker 이미지·노트북 결과가 들어갈 자리)")
    elif free_gb < MIN_DISK_GB:
        rep.item(WARN, "저장 공간", f"남은 공간 {free_gb:.0f}GB",
                 f"설치가 끝났다면 괜찮습니다. 3·4일차 Docker용으로 여유가 있으면 좋습니다(권장 {MIN_DISK_GB}GB)")
    else:
        rep.item(OK, "저장 공간", f"남은 공간 {free_gb:.0f}GB")

    if kind == "wsl2" and str(HERE).startswith("/mnt/"):
        rep.item(WARN, "작업 폴더", str(HERE),
                 "Windows 드라이브(/mnt/c)는 느립니다. WSL 홈(~)에 저장소를 받으세요 (가이드 2단계)")

    # 로컬 모델 권장은 setup.sh 와 같은 기준: 실제로 모델이 도는 곳의 메모리(WSL은 WSL 몫)
    return kind, ram


def check_cp2(rep: Report) -> None:
    rep.section("2단계", "Python·실습 패키지")
    v = sys.version_info
    if (v.major, v.minor) < MIN_PYTHON:
        rep.item(FAIL, "Python", platform.python_version(),
                 "`uv run check.py`로 실행하세요 (uv가 맞는 Python을 준비합니다)")
    else:
        rep.item(OK, "Python", platform.python_version())

    venv_bin = str(Path(sys.prefix) / "bin")
    outside = os.pathsep.join(d for d in os.environ.get("PATH", "").split(os.pathsep)
                              if d and Path(d) != Path(venv_bin))
    sys_py = shutil.which("python3", path=outside)
    if sys_py:
        code, out = run([sys_py, "-c", "import sys; print('%d.%d.%d' % sys.version_info[:3])"])
        sv = parse_version(out) if code == 0 else None
        if sv and sv[:2] < MIN_PYTHON:
            rep.item(OK, "시스템 python3", f"{out} ({sys_py}) — 실습에선 안 씀. 항상 `uv run ...`으로 실행 "
                     "(`python3 파일.py`로 실행하면 오류가 납니다)")

    in_venv = sys.prefix != getattr(sys, "base_prefix", sys.prefix)
    if not in_venv:
        rep.item(WARN, "가상환경", "실습 환경 밖에서 실행했습니다", "`uv run check.py`로 실행하세요")

    code, out = run(["uv", "--version"])
    if code == 0:
        uv_ver = parse_version(first_line(out).split()[1] if len(first_line(out).split()) > 1 else "")
        if uv_ver and uv_ver < MIN_UV:
            rep.item(FAIL, "uv", first_line(out),
                     "uv가 오래됐습니다. `uv self update` 실행 (안 되면 가이드 2단계 설치 명령 다시 실행)")
        else:
            rep.item(OK, "uv", first_line(out))
    else:
        rep.item(FAIL, "uv", "없음", "가이드 2단계의 uv 설치 명령을 실행하고 터미널을 다시 여세요")

    code, out = run(["git", "--version"])
    rep.item(OK if code == 0 else FAIL, "git", first_line(out) or "없음",
             "Windows(WSL): `sudo apt install -y git` / macOS: `xcode-select --install`")

    missing = []
    for dist, mod in PACKAGES:
        try:
            m = importlib.import_module(mod)
            ver = getattr(m, "__version__", "")
            rep.item(OK, dist, ver)
        except Exception as e:  # noqa: BLE001 — 어떤 오류든 설치 문제로 본다
            missing.append(dist)
            rep.item(FAIL, dist, type(e).__name__, "실습 폴더에서 `uv sync --inexact` 실행")
    if not missing:
        try:
            import torch  # noqa: PLC0415
            x = torch.ones(2, 2) @ torch.ones(2, 2)
            rep.item(OK, "torch 계산", f"CPU 연산 정상 (합계 {int(x.sum())})")
        except Exception as e:  # noqa: BLE001
            rep.item(FAIL, "torch 계산", str(e)[:80], "`uv sync --inexact --reinstall-package torch`")


def check_cp3(rep: Report, kind: str) -> None:
    rep.section("3단계", "Kiro (IDE·CLI)·Node.js·MCP")
    code, out = run(["kiro-cli", "--version"])
    if code != 0:
        rep.item(FAIL, "Kiro CLI", "없음", f"터미널에서 {KIRO_LOGIN} (설치하고 로그인까지 합니다)" if CODESPACES else
                 "가이드 kiro-setup-guide.md 4단계로 설치 (`kiro-cli: command not found`면 터미널 다시 열기)")
    else:
        rep.item(OK, "Kiro CLI", first_line(out))
        code, out = run(["kiro-cli", "whoami"], timeout=20)
        text = out.lower()
        if code == 0 and "identity center" in text:
            rep.item(OK, "Kiro CLI 로그인", "IAM Identity Center(과정 계정)")
        elif code == 0 and "logged in" in text:
            rep.item(FAIL, "Kiro CLI 로그인", f"{first_line(out)} (과정 계정 아님)",
                     "과정 계정이 아닙니다. `kiro-cli logout` 후 Your Organization으로 다시 로그인")
        else:
            rep.item(FAIL, "Kiro CLI 로그인", "로그인 안 됨", f"터미널에서 {KIRO_LOGIN}" if CODESPACES else "`kiro-cli login` (가이드 kiro-setup-guide.md 4-3)")

    ide_paths: list[Path] = []
    if kind == "mac":
        ide_paths = [Path("/Applications/Kiro.app"), Path.home() / "Applications" / "Kiro.app"]
    elif kind == "wsl2":
        ide_paths = list(Path("/mnt/c/Users").glob("*/AppData/Local/Programs/Kiro")) + \
                    [Path("/mnt/c/Program Files/Kiro")]
    found = next((p for p in ide_paths if p.exists()), None)
    sac = smart_app_control() if kind == "wsl2" else None
    if sac == 1:   # 켜져 있으면 Kiro IDE(서명 없는 파일 포함)를 Windows가 막아 창이 열리지 않는다
        rep.item(WARN, "Windows 스마트 앱 컨트롤", "켜짐 — 이대로는 Kiro IDE가 열리지 않습니다",
                 "kiro-setup-guide.md 3단계 'Smart App Control 확인': 끄거나, 켠 채로 Kiro CLI와 브라우저 JupyterLab으로 실습")
    elif sac == 0:
        rep.item(OK, "Windows 스마트 앱 컨트롤", "꺼짐 (Kiro IDE를 막지 않음)")
    elif sac == 2:
        rep.item(OK, "Windows 스마트 앱 컨트롤", "평가 상태 (나중에 차단 알림이 뜨면 kiro-setup-guide.md 3단계)")
    if found:
        rep.item(OK, "Kiro IDE", "설치됨 (로그인은 IDE 화면에서 직접 확인)")
        if kind == "wsl2":   # Windows의 Kiro는 그대로 두면 명령을 PowerShell에서 실행해 uv를 못 찾는다
            prof = kiro_windows_terminal()
            if prof is None:
                rep.item(WARN, "Kiro 터미널 기본값", "Kiro를 아직 한 번도 실행하지 않았습니다",
                         "Kiro 실행·로그인 뒤 kiro-setup-guide.md 3단계 'Windows: Kiro가 Ubuntu(WSL2)를 쓰게 맞추기'")
            elif "WSL" in prof.upper():
                rep.item(OK, "Kiro 터미널 기본값", f"{prof} (Kiro가 Ubuntu에서 명령 실행)")
            else:
                rep.item(FAIL, "Kiro 터미널 기본값", f"{prof or 'PowerShell(기본값)'} — Kiro가 명령을 Windows 쪽에서 실행해 uv를 못 찾습니다",
                         "Kiro에서 Ctrl+Shift+P → Terminal: Select Default Profile → Ubuntu-24.04 (WSL) (kiro-setup-guide.md 3단계)")
    elif not CODESPACES:
        rep.item(WARN, "Kiro IDE", "설치 위치를 찾지 못했습니다",
                 "설치했다면 무시하세요. 안 했다면 kiro-setup-guide.md 3단계")

    check_node(rep)
    check_mcp(rep, kind)


def check_node(rep: Report) -> None:
    code, out = run(["node", "--version"])
    if code != 0:
        rep.item(FAIL, "Node.js", "없음", "kiro-setup-guide.md 6-1로 설치 (playwright MCP에 필요)")
        return
    ver = first_line(out).lstrip("v")
    try:
        major = int(ver.split(".")[0])
    except ValueError:
        major = 0
    if major < MIN_NODE:
        rep.item(FAIL, "Node.js", f"v{ver}", f"Node.js {MIN_NODE} 이상이 필요합니다. kiro-setup-guide.md 6-1로 다시 설치")
    else:
        rep.item(OK, "Node.js", f"v{ver}")
    code, _ = run(["npx", "--version"])
    if code != 0:
        rep.item(FAIL, "npx", "없음", "Node.js를 다시 설치하세요 (npx는 Node.js에 포함)")


def load_mcp_servers(path: Path) -> dict | None:
    """mcp.json의 mcpServers를 읽는다. 파일이 없으면 None, 깨졌으면 {'__error__': ...}."""
    if not path.is_file():
        return None
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data.get("mcpServers", {}) or {}
    except (OSError, ValueError) as e:
        return {"__error__": str(e)}


MCP_FIX = f"터미널에서 {KIRO_LOGIN} (4일차에 씁니다)" if CODESPACES else "kiro-setup-guide.md 6단계로 MCP 등록"


def check_mcp_file(rep: Report, label: str, paths: list[Path], want_headless: bool) -> None:
    """여러 설정 파일(전역·작업 폴더)을 합쳐 필요한 MCP 서버가 있는지 본다."""
    merged: dict = {}
    found_any = False
    for path in paths:
        servers = load_mcp_servers(path)
        if servers is None:
            continue
        found_any = True
        if "__error__" in servers:
            rep.item(FAIL, f"MCP 설정 ({label})", f"{path} 형식 오류",
                     "JSON 문법(쉼표·괄호)을 확인하세요")
            return
        merged.update(servers)
    if not found_any:
        rep.item(FAIL, f"MCP 설정 ({label})", "설정 파일 없음", MCP_FIX)
        return

    missing = [name for name in MCP_SERVERS if name not in merged]
    if missing:
        rep.item(FAIL, f"MCP 설정 ({label})", f"없음: {', '.join(missing)}", MCP_FIX)
        return
    disabled = [name for name in MCP_SERVERS if merged[name].get("disabled")]
    if disabled:
        rep.item(WARN, f"MCP 설정 ({label})", f"꺼져 있음: {', '.join(disabled)}",
                 "설정에서 \"disabled\": true를 지우세요")
        return
    rep.item(OK, f"MCP 설정 ({label})", ", ".join(MCP_SERVERS))

    if want_headless:
        args = merged["playwright"].get("args", [])
        if "--headless" not in args:
            rep.item(WARN, f"playwright 실행 방식 ({label})", "화면 표시 모드",
                     "WSL에서는 headless로 등록하세요 (kiro-setup-guide.md 6-2)")


def check_mcp(rep: Report, kind: str) -> None:
    home_cfg = Path.home() / ".kiro" / "settings" / "mcp.json"
    work_cfg = Path.cwd() / ".kiro" / "settings" / "mcp.json"
    if kind == "wsl2":
        check_mcp_file(rep, "CLI·WSL", [home_cfg, work_cfg], want_headless=True)
        win_cfgs = list(Path("/mnt/c/Users").glob("*/.kiro/settings/mcp.json"))
        if win_cfgs:
            check_mcp_file(rep, "IDE·Windows", win_cfgs, want_headless=False)
        else:
            rep.item(WARN, "MCP 설정 (IDE·Windows)", "찾지 못했습니다",
                     "IDE에서도 등록하세요 (kiro-setup-guide.md 6-3)")
    else:
        check_mcp_file(rep, "CLI" if CODESPACES else "IDE·CLI 공통", [home_cfg, work_cfg], want_headless=False)


def check_cp4(rep: Report, ram_gb: float | None, quick: bool, kind: str = "") -> None:
    rep.section("4단계", "LLM (Ollama·Upstage·Gemini)")
    # 사양(GPU·메모리)으로 추천한 모델 (setup.sh 와 같은 common/hardware.py). .env 에 직접 고른 OLLAMA_MODEL 이 있으면 그것
    from common import hardware, llm  # noqa: PLC0415
    llm.load_env()
    adv = hardware.recommend(hardware.detect())
    value, manual = hardware.current_setting()
    want = value if manual else adv.model
    rep.item(OK, "사양 기준 추천", f"{adv.model} · {adv.device}" + (f" (.env 에 직접 고른 {value} 사용)" if manual and value != adv.model else ""))
    uses = value or hardware.DEFAULT_MODEL   # 노트북이 실제로 부르는 모델 (common/llm.py 와 같은 규칙)
    if not manual and uses != adv.model:
        rep.item(WARN, "노트북이 쓰는 모델", f"{uses} (추천은 {adv.model})", "`bash setup.sh` 를 다시 실행하면 추천 모델로 바뀝니다")

    code, out = run(["ollama", "--version"])
    if CODESPACES and code != 0:
        rep.item(OK, "Ollama(로컬 모델)", "없어도 됩니다. Gemini로 합니다 (받아 보려면 막혔을 때 가이드 '2일차에 로컬 모델 받기')")
        return
    try:
        tags = http_json(f"{OLLAMA_URL}/api/tags")
    except (urllib.error.URLError, OSError, ValueError):
        tags = None
    if code == 0:
        rep.item(OK, "Ollama 설치", first_line(out).replace("ollama version is ", ""))
    elif tags is not None:
        # 다른 WSL Ubuntu(기존에 쓰던 것)에 설치된 Ollama 서버가 켜져 있으면 그대로 쓸 수 있다 (WSL은 네트워크를 같이 씀)
        rep.item(WARN, "Ollama 설치", "이 Ubuntu에는 명령이 없지만 켜져 있는 Ollama 서버를 씁니다 (다른 WSL Ubuntu 등)",
                 "터미널에서 `ollama` 명령도 쓰려면 가이드 4-1 설치 명령 실행")
    else:
        rep.item(FAIL, "Ollama 설치", "명령을 찾지 못했습니다", "가이드 4단계 설치 명령 실행")

    if tags is None:
        rep.item(WARN if CODESPACES else FAIL, "Ollama 서버", "응답 없음",
                 "`nohup ollama serve > ~/.ollama-serve.log 2>&1 &` 를 치고 다시 점검" if CODESPACES else
                 "터미널에서 `sudo systemctl start ollama` 실행 후 다시 점검 (macOS는 Ollama 앱 실행)")
        return
    rep.item(OK, "Ollama 서버", OLLAMA_URL)

    names = [m.get("name", "") for m in tags.get("models", [])]
    have = [n for n in names if n in hardware.MODELS]
    if want in names:
        model = want
        rep.item(OK, "권장 모델", f"{want} 있음")
    elif have:
        model = have[0]
        rep.item(WARN, "권장 모델", f"{model} 있음, 쓸 모델은 {want}", f"`ollama pull {want}`")
    else:
        rep.item(WARN if CODESPACES else FAIL, "권장 모델", "없음", f"`ollama pull {want}`")
        return

    if not any(n.startswith("bge-m3") for n in names):
        rep.item(WARN, "임베딩 모델", "bge-m3 없음", "`ollama pull bge-m3` (3일차 RAG에 필요, 약 1.2GB)")
    else:
        rep.item(OK, "임베딩 모델", "bge-m3")

    if quick:
        rep.item(WARN, "응답 테스트", "--quick 이라 생략")
        return
    payload = {
        "model": model,
        "messages": [{"role": "system", "content": "항상 한국어로 답하세요."}, {"role": "user", "content": "공장 전력 데이터를 분석할 때 먼저 볼 것을 한 문장으로 알려 줘."}],
        "max_tokens": 40,
    }
    try:
        http_json(f"{OLLAMA_URL}/api/generate", {"model": model}, timeout=300)  # 모델을 먼저 올려 둔다. 올리는 시간이 속도에 섞이지 않게
        t0 = time.perf_counter()
        res = http_json(f"{OLLAMA_URL}/v1/chat/completions", payload, timeout=180)
        sec = time.perf_counter() - t0
        text = res["choices"][0]["message"]["content"].strip().replace("\n", " ")
        toks = res.get("usage", {}).get("completion_tokens") or 0
        speed = f", 초당 약 {toks / sec:.1f}토큰" if toks and sec else ""
        rep.item(OK, "응답 테스트", f"{sec:.1f}초{speed} · \"{text[:40]}\"")
        rep.item(OK, "실행 장치", hardware.processor(model))
        small = hardware.smaller(model)
        if small and (sec > 60 or (toks and sec and toks / sec < hardware.SLOW_TOK_S)):
            rep.item(WARN, "응답 속도", "느립니다", f"`uv run python -m common.hardware --use {small}` 로 더 작은 모델")
    except (urllib.error.URLError, OSError, KeyError, ValueError) as e:
        broken = (Path.home() / ".ollama-installing").exists()   # download.sh 의 설치가 끊긴 표시
        rep.item(FAIL, "응답 테스트", str(e)[:80],
                 "Ollama 설치가 중간에 끊겼습니다. `bash download.sh`를 다시 실행" if broken else f"`ollama run {model}`으로 직접 확인")


def check_llm_api(rep: Report, quick: bool) -> None:
    """클라우드 LLM API(Upstage·Gemini). 둘 중 하나 이상은 동작해야 한다."""
    try:
        from common import llm  # noqa: PLC0415 — labs/common/llm.py
    except Exception as e:  # noqa: BLE001
        rep.item(FAIL, "LLM 모듈", f"common/llm.py를 불러오지 못함 ({type(e).__name__})",
                 "실습 폴더(labs)에서 `uv run check.py`로 실행하세요")
        return
    llm.load_env()
    if not llm.ENV_FILE.is_file():
        rep.item(WARN, ".env 파일", "없음", "`cp .env.example .env` 후 Gemini 키를 넣으세요 (세팅 가이드 4-2)")

    working = 0
    from common import keycheck  # noqa: PLC0415
    for name in ("gemini", "upstage"):
        p = llm.PROVIDERS[name]
        label = f"{name} API"
        # Upstage 는 견줘 보기용이고, 새로 가입한 계정은 크레딧이 없어 403이 나는 것이 보통이다. Gemini 가 되면 주의로 세지 않는다
        extra = name == "upstage" and working > 0
        if extra and not os.environ.get(p.key_env or "", "").strip():
            rep.item(OK, label, "키 없음 (Gemini 가 되니 괜찮습니다)")
            continue
        if not os.environ.get(p.key_env or "", "").strip():
            rep.item(WARN, label, f"{p.key_env} 없음", f"{p.signup} 에서 발급 → labs/.env에 입력 (가이드 4-2)")
            continue
        if quick:
            rep.item(WARN, label, "키 있음, --quick 이라 호출 생략")
            working += 1
            continue
        t0 = time.perf_counter()
        try:
            text = llm.chat("공장 전력 데이터를 분석할 때 먼저 볼 것을 한 문장으로 알려 줘.", provider=name, max_tokens=60).replace("\n", " ")
            rep.item(OK, label, f"{p.default_model} · {time.perf_counter() - t0:.1f}초 · \"{text[:40]}\"")
            working += 1
        except Exception as e:  # noqa: BLE001 — 인증·네트워크·크레딧 오류를 그대로 보여준다
            kind = keycheck.why(e)
            meaning, fix = keycheck.FIXES[kind]
            if extra and kind == "no_credit":
                rep.item(OK, label, f"{meaning} (Gemini 가 되니 괜찮습니다)")
            else:
                rep.item(WARN if extra or kind == "no_credit" else FAIL, label, f"{meaning} ({type(e).__name__})", fix)
    chosen = (os.environ.get("LLM_PROVIDER") or "").strip().lower()
    from common import cli_llm  # noqa: PLC0415
    ready = [n for n in llm.CLI if cli_llm.why_not(n) is None]   # 키 대신 로그인으로 쓰는 것. 부르지는 않고 로그인만 본다
    if ready:
        rep.item(OK, "Kiro, Claude 로 답하기", f"로그인됨: {', '.join(ready)} (labs/.env 에 LLM_PROVIDER={ready[0]} 로 쓸 수 있음)")
    if chosen in llm.CLI and chosen not in ready:
        rep.item(FAIL, f"LLM_PROVIDER={chosen}", cli_llm.why_not(chosen) or "", cli_llm.LOGIN[chosen])
    elif working == 0 and ready:
        rep.item(WARN, "클라우드 LLM", "Gemini 키 없음 (Kiro 나 Claude 로 할 수 있음)",
                 "Gemini 키를 넣거나(가이드 4-2), labs/.env 에 LLM_PROVIDER=" + ready[0])
    elif working == 0 and chosen == "ollama":
        rep.item(WARN, "클라우드 LLM", "키 없음 (LLM_PROVIDER=ollama 라 로컬만 씀)",
                 "이미지·한국어 품질이 필요하면 Gemini 키를 넣으세요 (가이드 4-2)")
    elif working == 0:
        rep.item(FAIL, "클라우드 LLM", "동작하는 API가 없습니다",
                 "Gemini 키를 만들어 labs/.env에 넣으세요 (가이드 4-2)")


def check_cp5(rep: Report) -> None:
    rep.section("5단계", "AWS CLI·Docker·실습 데이터")
    # AWS CLI는 4일차에 내 노트북의 가짜 AWS(Floci)에 명령을 보낼 때 쓴다. AWS 계정·로그인은 쓰지 않으므로 검사하지 않는다
    code, out = run(["aws", "--version"])
    if code == 0:
        rep.item(OK, "AWS CLI", first_line(out).split(" ")[0])
    else:
        rep.item(WARN, "AWS CLI", "없음", "가이드 5단계 설치 명령 실행 (4일차에 내 노트북의 가짜 AWS에 명령을 보낼 때 씁니다)")

    code, out = run(["docker", "--version"])
    if code != 0:
        rep.item(FAIL, "Docker", "없음", "가이드 5단계로 Docker Desktop 설치 (Windows는 설정 → WSL integration → additional distros에서 Ubuntu-24.04 고르기)")
    else:
        rep.item(OK, "Docker", first_line(out).replace("Docker version ", "").split(",")[0])
        code, out = run(["docker", "info", "--format", "{{.ServerVersion}}"], timeout=20)
        if code == 0 and out.strip():
            rep.item(OK, "Docker 실행 상태", f"엔진 {first_line(out)}")
        elif "permission denied" in out.lower():
            # Docker Desktop 이 WSL 연결을 켜며 docker 그룹에 넣었지만, 이미 열린 창에는 반영 안 됨
            rep.item(FAIL, "Docker 실행 상태", "권한 없음 (docker.sock permission denied)",
                     "WSL2(Ubuntu) 터미널을 모두 닫고 새로 열기. 그래도 같으면 PowerShell에서 `wsl --shutdown` 후 Ubuntu 다시 열기")
        else:
            rep.item(FAIL, "Docker 실행 상태", "Docker 엔진에 연결할 수 없습니다",
                     "Docker Desktop 앱을 켜세요 (Windows는 설정 → WSL integration → additional distros에서 Ubuntu-24.04 고르기 → WSL2 터미널 새로 열기)")

    for name, path in DATA_ITEMS:
        if path.is_file():
            rep.item(OK, name, f"{path.stat().st_size / 1024**2:.1f}MB")
        else:
            rep.item(FAIL, name, "없음", "실습 폴더(labs)에서 `uv run python tools/generate_power.py` 실행 (약 20초)")
    for name, path in DATA_OPTIONAL:
        if path.is_file():
            rep.item(OK, name, f"{path.stat().st_size / 1024**2:.1f}MB")
        else:
            rep.item(WARN, name, "없음", "프로젝트에서 쓸 때 강사가 안내하는 링크로 받아 labs/data/power_daton/ 에 두세요")


def main() -> int:
    ap = argparse.ArgumentParser(description="개발환경 점검")
    ap.add_argument("--quick", action="store_true", help="Ollama 응답 테스트 생략")
    args = ap.parse_args()

    print("동의대 동계 AI 교육 — 개발환경 점검")
    print(f"가이드: {GUIDE}")
    print(f"실행 중인 Python: {platform.python_version()} ({sys.executable})")
    rep = Report()
    kind, ram = check_cp1(rep)
    if kind == "windows":
        print("\nWindows에서 직접 실행하면 나머지 점검이 의미가 없어 여기서 멈춥니다.")
    else:
        check_cp2(rep)
        check_cp3(rep, kind)
        check_cp4(rep, ram, args.quick, kind)
        check_llm_api(rep, args.quick)
        check_cp5(rep)

    summary = " | ".join(f"{cp} {st}" for cp, st in rep.cp_status.items())
    print("\n== 요약 (과정 슬랙 채널에 붙여 넣기) ==")
    print(f"  {platform.node()} · {kind} · {summary}")
    failed = [cp for cp, st in rep.cp_status.items() if st == FAIL]
    if failed:
        banner = f"[실패] 문제가 있습니다: {', '.join(failed)}"
        if USE_COLOR:
            banner = f"{_COLOR[FAIL]}\033[1m{banner}{_RESET}"
        print(f"\n  {banner}")
        print("  위에서 [실패] 줄 아래의 → 안내를 따라 고친 뒤 `uv run check.py`를 다시 실행하세요.")
        print("  해결이 안 되면 '막혔을 때' 가이드대로 하세요: https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student/blob/main/guides/stuck-guide.md")
        return 1
    print("  모든 필수 점검 통과! [주의] 항목은 안내를 읽고 필요하면 고치세요.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
