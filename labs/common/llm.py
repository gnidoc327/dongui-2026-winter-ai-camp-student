"""LLM 호출 공통 함수 — Ollama(로컬) / Upstage / Gemini / Kiro / Claude 를 같은 코드로 씁니다.

앞의 세 곳은 OpenAI 방식 API를 지원하고, Kiro와 Claude는 로그인해 둔 CLI를 불러 같은 모양으로 맞춥니다(common/cli_llm.py).
그래서 어디를 쓸지는 설정(.env)만 바꾸면 됩니다.

설정 (labs/.env, 예시는 labs/.env.example):
    LLM_PROVIDER=gemini        # gemini | kiro | ollama | upstage | claude
                               # 모델까지 고르려면 뒤에 붙인다: gemini:gemini-3.6-flash, kiro:claude-sonnet-5.6, ollama:gemma3:4b
                               # 노트북은 첫 코드 칸에서 고른 것이 이 줄보다 먼저다
    LLM_MODEL=                 # 비우면 기본 모델 (LLM_PROVIDER 쪽 모델 이름)
    OLLAMA_MODEL=gemma3:4b     # 로컬 모델 (setup.sh 가 사양에 맞춰 추천: python -m common.hardware)
    UPSTAGE_API_KEY=...
    GEMINI_API_KEY=...

사용:
    from common.llm import chat
    print(chat("이번 주 전력 사용량을 한 문단으로 요약해 줘: 설비A 1200kWh, 설비B 800kWh"))
    print(chat("이 부품의 결함을 설명해 줘", images=["불량사진.png"]))   # 이미지: upstage 만 안 됨
    print(chat("안녕하세요", provider="kiro:claude-sonnet-5.6"))        # 이번 한 번만 다른 모델로
    compare("안녕하세요", ["gemini", "kiro", "ollama:gemma3:4b"])       # 같은 질문을 여러 모델에게

터미널에서 바로 시험:
    uv run python -m common.llm "안녕하세요"
    uv run python -m common.llm --provider gemini "안녕하세요"
    uv run python -m common.llm --provider kiro "안녕하세요"       # 먼저 로그인: bash kiro-login.sh

주의: 원본 데이터는 보내지 말고 집계한 숫자만 넣으세요.
      무료 등급(Gemini 등)은 보낸 내용이 서비스 개선에 쓰일 수 있습니다.
"""

from __future__ import annotations

import argparse
import base64
import functools
import os
import sys
import time
from dataclasses import dataclass
from pathlib import Path

ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


@dataclass(frozen=True)
class Provider:
    name: str
    base_url: str
    default_model: str
    key_env: str | None  # API 키 환경변수 이름 (Ollama는 없음)
    signup: str


PROVIDERS = {
    "ollama": Provider("ollama", "http://localhost:11434/v1", "gemma3:4b", None,
                       "https://ollama.com/download"),
    "upstage": Provider("upstage", "https://api.upstage.ai/v1", "solar-mini-4-5", "UPSTAGE_API_KEY",
                        "https://console.upstage.ai/api-keys"),
    "gemini": Provider("gemini", "https://generativelanguage.googleapis.com/v1beta/openai/",
                       "gemini-3.5-flash-lite", "GEMINI_API_KEY", "https://aistudio.google.com/apikey"),
    # 키 대신 로그인으로 쓴다. 주소는 common.cli_llm 을 켜 두었을 때 다른 프로그램이 부르는 곳이다
    "kiro": Provider("kiro", "http://localhost:11435/v1", "claude-sonnet-5.6", None, "터미널에서 bash kiro-login.sh"),
    "claude": Provider("claude", "http://localhost:11435/v1", "sonnet", None, "터미널에서 claude"),
}
CLI = ("kiro", "claude")   # 로그인해 둔 CLI를 불러 쓰는 것 (common/cli_llm.py)


class LLMConfigError(RuntimeError):
    """설정(공급자 이름, API 키)이 잘못됐을 때."""


def load_env(path: Path = ENV_FILE) -> None:
    """labs/.env 를 읽어 환경변수로 넣는다. 이미 값이 있는 환경변수는 덮어쓰지 않는다."""
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.split(" #", 1)[0].strip().strip('"').strip("'")
        # 빈 줄(GEMINI_API_KEY=)은 건너뛰고, 아직 비어 있는 값은 채운다.
        # 그래서 키를 파일 아래에 따로 붙여 넣어도, 노트북 실행 중에 키를 넣어도 다음 호출부터 반영된다.
        if value and not os.environ.get(key):
            os.environ[key] = value


def split_name(text: str | None) -> tuple[str, str]:
    """"kiro:claude-sonnet-5.6" 을 ("kiro", "claude-sonnet-5.6") 로 나눈다. 모델을 안 적었으면 뒤는 빈칸."""
    name, _, model = (text or "").strip().partition(":")
    return name.strip().lower(), model.strip()


_warned_fallback = False
_kiro = {"ok": False, "seen": -999.0}   # 실습 서버에서 Kiro 에 로그인해 두었는지 (안 했으면 1분마다 다시 본다)


def _instead() -> Provider:
    """키가 없을 때 대신 답할 곳. 실습 서버에서 Kiro 에 로그인해 두었으면 Kiro, 아니면 로컬 ollama."""
    if LAB_SERVER and not _kiro["ok"] and time.monotonic() - _kiro["seen"] > 60:
        from .cli_llm import why_not
        _kiro.update(ok=why_not("kiro") is None, seen=time.monotonic())
    return PROVIDERS["kiro" if _kiro["ok"] else "ollama"]


def get_provider(name: str | None = None) -> Provider:
    """공급자를 고른다. .env 의 공급자 키가 아직 없으면(1일차 키 발급 전) 로컬 ollama(실습 서버에서는 로그인해 둔 Kiro)로 대신 답한다.
    provider="gemini" 처럼 직접 고른 경우에는 대신하지 않고 키 안내 오류를 낸다."""
    global _warned_fallback
    load_env()
    explicit = name is not None
    name = split_name(name or os.environ.get("LLM_PROVIDER") or "ollama")[0]
    if name not in PROVIDERS:
        raise LLMConfigError(f"LLM_PROVIDER='{name}'는 지원하지 않습니다. {', '.join(PROVIDERS)} 중 하나를 쓰세요.")
    p = PROVIDERS[name]
    if not explicit and p.key_env and not os.environ.get(p.key_env, "").strip():
        # Upstage 새 계정은 크레딧이 없어 403 이 나므로 Upstage 로는 저절로 넘어가지 않는다
        sub = _instead()
        if not _warned_fallback:
            who = "로그인해 둔 Kiro" if sub.name == "kiro" else f"로컬 ollama({ollama_model()})"
            print(f"[안내] labs/.env 에 {p.key_env} 가 아직 없어 {who}로 대신 답합니다. "
                  f"키 발급: {p.signup} (세팅 가이드 4-2)", file=sys.stderr)
            _warned_fallback = True
        return sub
    return p


def ollama_model() -> str:
    load_env()
    return os.environ.get("OLLAMA_MODEL", "").strip() or PROVIDERS["ollama"].default_model


def get_client(provider: str | None = None):
    """(OpenAI 클라이언트, 모델 이름)을 돌려준다."""
    p = get_provider(provider)
    if p.key_env:
        key = os.environ.get(p.key_env, "").strip()
        if not key:
            raise LLMConfigError(
                f"{p.key_env}가 없습니다. {p.signup} 에서 키를 만들고 labs/.env 에 "
                f"{p.key_env}=발급받은키 를 넣으세요."
            )
    else:
        key = "ollama"  # Ollama는 키가 필요 없지만 값은 있어야 함
    name, model = split_name(provider)
    env_name, env_model = split_name(os.environ.get("LLM_PROVIDER") or "ollama")
    if not model and p.name == env_name and name in ("", env_name):
        model = env_model or os.environ.get("LLM_MODEL", "").strip()   # 대신 ollama 로 왔으면 LLM_MODEL(다른 공급자 모델)은 쓰지 않음
    if p.name == "ollama" and not model:
        model = ollama_model()
    if p.name in CLI:
        from .cli_llm import Client
        return Client(p.name), (model or p.default_model)
    from openai import OpenAI  # 실습 환경(uv sync)에 들어 있음
    client = OpenAI(base_url=p.base_url, api_key=key, timeout=120 if p.key_env else 900)   # 로컬 모델은 느린 노트북에서 긴 답에 2~3분 걸린다
    if p.name == "ollama":   # qwen3.5, gemma4 처럼 생각부터 하는 모델은 생각만 하다가 답이 비거나 열 배 느리다. 생각을 끈다
        client.chat.completions.create = functools.partial(client.chat.completions.create, reasoning_effort="none")
    if p.key_env:   # 클라우드: 무료 등급은 1분에 보낼 수 있는 횟수가 정해져 있다 (Gemini 무료 등급 15번, 2026-12 확인)
        _wait_on_rate_limit(client, p.name)
    model = model or p.default_model
    if p.name == "gemini" and "lite" not in model:
        _room_to_think(client, "minimal" if model.startswith("gemma") else "low")
    return client, model


def _room_to_think(client, effort: str) -> None:
    """큰 Gemini 모델은 답하기 전에 생각부터 하고, 그 생각도 max_tokens 에서 빠져 답이 잘리거나 빈다. 생각을 줄이고 자리를 더 준다."""
    create = client.chat.completions.create

    def roomy_create(*args, max_tokens: int = 1024, **kwargs):
        return create(*args, max_tokens=max_tokens + 2048, **{"reasoning_effort": effort, **kwargs})

    client.chat.completions.create = roomy_create


def is_daily_limit(text: str) -> bool:
    """한도 오류의 글이 하루 한도(Gemini의 quotaId "…PerDay…")를 말하는지."""
    return "perday" in text.lower().replace(" ", "").replace("_", "")


def _retry_seconds(err) -> float | None:
    """한도 오류(429)가 알려 준 기다릴 시간(초). 못 읽으면 20초. 기다려도 소용없으면 None(하루·한 달 한도, 1분 넘게 기다리라는 것)."""
    import re
    text = str(getattr(getattr(err, "response", None), "text", "")) + str(err)
    if is_daily_limit(text) or "usage_limit_exceeded" in text:   # 하루 한도에도 "retry in 11s"처럼 짧게 적혀 올 때가 있다
        return None
    m = re.search(r"retry in ([0-9.]+)\s*s", text)
    wait = float(m.group(1)) + 1 if m else 20.0
    return wait if wait <= 70 else None


DAILY_LIMIT_HELP = ("{name} 무료 한도(하루에 보낼 수 있는 횟수)를 다 썼습니다. 기다려도 바로 풀리지 않습니다. "
                    "노트북은 첫 코드 칸에서 다른 모델(gemini-3.1-flash-lite, kiro, ollama)의 줄을 고르고 다시 실행합니다. "
                    "예제는 labs/.env 의 LLM_PROVIDER 를 바꾸고 다시 켭니다. Gemini는 한국 시각 오후 5시에 다시 찹니다.")
BUSY_HELP = ("{name} 서버가 붐벼 답을 받지 못했습니다. 키나 코드 문제가 아닙니다. 1~2분 뒤에 다시 하거나, "
             "첫 코드 칸에서 다른 모델(기본은 gemini-3.5-flash-lite)을 고르고 다시 실행합니다.")


def _wait_on_rate_limit(client, name: str, tries: int = 4) -> None:
    """client.chat.completions.create 가 분당 한도(429)에 걸리면 안내를 찍고 기다렸다가 다시 보내게 한다."""
    from openai import APIConnectionError, APITimeoutError, InternalServerError, RateLimitError
    # 라이브러리가 말없이 다시 보내는 기능은 끈다(안내 없이 멈춘 것처럼 보인다). 다시 보내기는 아래에서 직접 한다
    create = client.with_options(max_retries=0).chat.completions.create

    def patient_create(*args, **kwargs):
        hiccups = 0
        for n in range(tries + 1):
            while True:
                try:
                    return create(*args, **kwargs)
                except RateLimitError as e:
                    wait = _retry_seconds(e)
                    if n == tries or wait is None:
                        if is_daily_limit(str(getattr(getattr(e, "response", None), "text", "")) + str(e)):
                            raise LLMConfigError(DAILY_LIMIT_HELP.format(name=name)) from e
                        raise
                    print(f"[안내] {name} 무료 한도(1분에 보낼 수 있는 횟수)에 걸려 {wait:.0f}초 기다렸다가 이어서 합니다.",
                          file=sys.stderr)
                    time.sleep(wait)
                    break
                except (APIConnectionError, InternalServerError) as e:   # 잠깐 끊김·서버 오류는 두 번까지 조용히 다시
                    hiccups += 1
                    if isinstance(e, APITimeoutError) or (hiccups > 2 and getattr(e, "status_code", None) == 503):
                        raise LLMConfigError(BUSY_HELP.format(name=name)) from e
                    if hiccups > 2:
                        raise
                    time.sleep(2)

    client.chat.completions.create = patient_create


DEFAULT_SYSTEM = "당신은 제조 현장 데이터를 돕는 조수입니다. 항상 한국어로 답하세요."
IMAGE_PROVIDERS = {"ollama", "gemini", "kiro", "claude"}  # 이 과정에서 이미지 입력을 확인한 공급자
LAB_SERVER = Path("/opt/dongui").is_dir()   # 강사가 준비한 실습 서버. 그래픽카드가 없어 로컬 모델이 그림 한 장을 읽는 데 4분 넘게 걸린다


def vision_provider() -> str:
    """그림을 읽을 공급자. 지금 쓰는 LLM이 못 읽으면 로컬 ollama. 실습 서버에서는 로컬 대신 로그인해 둔 Kiro나 Claude."""
    name = get_provider().name
    if name not in IMAGE_PROVIDERS:
        name = "ollama"
    if name == "ollama" and LAB_SERVER:
        from .cli_llm import why_not
        name = next((n for n in CLI if why_not(n) is None), name)
    return name


def _image_part(path: str | Path) -> dict:
    p = Path(path)
    mime = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
            ".bmp": "image/bmp", ".webp": "image/webp"}.get(p.suffix.lower(), "image/png")
    data = base64.b64encode(p.read_bytes()).decode()
    return {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{data}"}}


def chat(prompt: str, *, images: list[str | Path] | None = None, system: str | None = DEFAULT_SYSTEM,
         provider: str | None = None, model: str | None = None,
         max_tokens: int = 512, temperature: float = 0.3) -> str:
    """질문 하나(+이미지 여러 장)를 보내고 답 문자열을 돌려준다."""
    p = get_provider(provider)
    if images and p.name not in IMAGE_PROVIDERS:
        raise LLMConfigError(f"이미지 입력은 {', '.join(sorted(IMAGE_PROVIDERS))}로 실습합니다. 노트북에서는 provider=\"gemini\", 터미널에서는 --provider gemini 처럼 바꿔 주세요.")
    client, default_model = get_client(provider)
    messages = []
    if system:
        messages.append({"role": "system", "content": system})
    if images:
        content = [{"type": "text", "text": prompt}] + [_image_part(i) for i in images]
        messages.append({"role": "user", "content": content})
    else:
        messages.append({"role": "user", "content": prompt})
    res = client.chat.completions.create(
        model=model or default_model,
        messages=messages,
        max_tokens=max_tokens,
        temperature=temperature,
    )
    return (res.choices[0].message.content or "").strip()


def compare(question: str, models: list[str], **kwargs) -> None:
    """같은 질문을 여러 모델에게 차례로 묻고 답과 걸린 시간을 보여 준다. 못 쓰는 모델은 까닭을 적고 넘어간다.
    models 는 ["gemini", "kiro:claude-sonnet-5.6", "ollama:gemma3:4b"] 처럼 적는다."""
    from .keycheck import FIXES, why
    for m in models:
        name, model = split_name(m)
        print(f"===== {name} {model}".rstrip() + " =====", flush=True)
        t0 = time.perf_counter()
        try:
            print(chat(question, provider=m, **kwargs) or "(답이 비어 있습니다)")
            print(f"-> {time.perf_counter() - t0:.1f}초\n", flush=True)
        except LLMConfigError as e:   # 키가 없거나 로그인하지 않음
            print(f"건너뜁니다: {e}\n", flush=True)
        except Exception as e:  # noqa: BLE001 - 한 모델이 안 되어도 나머지는 이어서 묻는다
            kind = why(e)
            if name == "ollama" and kind == "model":
                text = f"아직 받지 않은 모델입니다. 터미널에서 ollama pull {model or ollama_model()}"
            elif name == "ollama" and kind == "network":
                text = "Ollama가 꺼져 있습니다. Windows는 WSL2 터미널에서 sudo systemctl start ollama, macOS는 Ollama 앱을 켭니다"
            else:
                text = str(e) if kind == "other" else ". ".join(FIXES[kind])
            print(f"건너뜁니다: {text}\n", flush=True)


def extract_json(text: str):
    """LLM 답에서 JSON 부분만 꺼내 파이썬 값으로 바꾼다 (```json 코드 블록, 앞뒤 설명 무시)."""
    import json
    import re

    m = re.search(r"```(?:json)?\s*(.*?)```", text, re.S)
    body = m.group(1) if m else text
    start = min([i for i in (body.find("{"), body.find("[")) if i >= 0], default=-1)
    if start < 0:
        raise ValueError(f"JSON을 찾지 못했습니다: {text[:200]}")
    end = max(body.rfind("}"), body.rfind("]"))
    return json.loads(body[start:end + 1])


def chat_json(prompt: str, *, retries: int = 2, safe: bool = False, **kwargs):
    """JSON으로만 답하게 하고 파이썬 dict/list로 돌려준다. 형식이 틀리면 다시 시킨다.
    safe=True 이면 끝내 JSON을 못 받아도 멈추지 않고 None 을 돌려준다(에이전트 반복용)."""
    ask = prompt + "\n\n설명 없이 JSON만 출력하세요."
    last = ""
    for _ in range(retries + 1):
        last = chat(ask, temperature=0.0, **kwargs)
        try:
            return extract_json(last)
        except ValueError:
            ask = prompt + "\n\n앞의 답이 올바른 JSON이 아니었습니다. 다른 글 없이 JSON만 출력하세요."
    if safe:
        return None
    raise ValueError(f"JSON 답을 받지 못했습니다: {last[:200]}")


def main() -> int:
    ap = argparse.ArgumentParser(description="LLM 한 번 호출해 보기")
    ap.add_argument("prompt", nargs="?", default="공장 전력 데이터를 분석할 때 가장 먼저 확인할 것을 두 문장으로 알려 줘.")
    ap.add_argument("--provider", help=f"{', '.join(PROVIDERS)}. 모델까지: kiro:claude-sonnet-5.6. 비우면 .env의 LLM_PROVIDER")
    ap.add_argument("--model", help="비우면 공급자 기본 모델")
    ap.add_argument("--image", action="append", help="이미지 파일 (여러 번 지정 가능)")
    args = ap.parse_args()

    try:
        p = get_provider(args.provider)
        t0 = time.perf_counter()
        answer = chat(args.prompt, images=args.image, provider=args.provider, model=args.model)
    except LLMConfigError as e:
        print(f"[설정 오류] {e}", file=sys.stderr)
        return 1
    except Exception as e:  # noqa: BLE001 — 네트워크·인증 오류를 그대로 보여준다
        kind = type(e).__name__
        print(f"[설정 오류] {e}" if kind == "LLMConfigError" else f"[호출 실패] {kind}: {e}", file=sys.stderr)
        return 1
    print(f"[{p.name} · {args.model or get_client(args.provider)[1]} · {time.perf_counter() - t0:.1f}초]")
    print(answer)
    return 0


if __name__ == "__main__":
    sys.exit(main())
