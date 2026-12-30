"""API 키 확인 — Gemini·Upstage 키가 실제로 되는지 한 번씩 불러 보고, 안 되면 까닭과 고치는 법을 알려 줍니다.

노트북 1-4(day1/1_04_api_keys.ipynb)와 점검 스크립트(check.py)가 씁니다. 키 값은 어디에도 찍지 않습니다.

터미널에서:
    uv run python -m common.keycheck
"""

from __future__ import annotations

import os
import time
from pathlib import Path

from . import llm

CLOUD = ("gemini", "upstage")

# 까닭마다 (한 줄 뜻, 고치는 법)
FIXES = {
    "ok": ("됩니다", "할 일이 없습니다"),
    "no_key": ("키가 없습니다", "키를 만들어 labs/.env 에 붙여 넣고 저장합니다 (세팅 가이드 4-2)"),
    "bad_text": ("키 자리에 키가 아닌 글자가 있습니다", "labs/.env 의 그 줄을 지우고, 만든 곳의 복사 단추로 키만 다시 붙여 넣습니다 (한글·빈칸 없이)"),
    "wrong_key": ("키가 틀렸습니다", "키를 다시 복사해 labs/.env 에 넣습니다. 방금 만든 키라면 1분 뒤에 다시 해 봅니다"),
    "blocked": ("계정이나 키가 막혔습니다", "키를 만든 사이트에 로그인해 안내를 읽습니다. 바로 안 풀리면 노트북 첫 코드 칸에서 kiro 나 ollama 줄을 골라 계속합니다"),
    "verify": ("구글이 본인 휴대폰 확인을 요구합니다", "https://aistudio.google.com/projects 에서 Verify project 를 누르고 휴대폰으로 QR 코드를 찍습니다"),
    "no_credit": ("키는 맞지만 크레딧이 없습니다", "카드를 등록하지 않아도 됩니다. 수업은 Gemini 로 하고, Upstage 는 Playground 에서 견줘 봅니다"),
    "minute_limit": ("1분 한도에 걸렸습니다", "키는 맞습니다. 1분 뒤에 다시 실행합니다"),
    "day_limit": ("하루 한도를 다 썼습니다", "키는 맞습니다. 한도는 한국 시각 오후 5시(여름에는 4시)에 다시 찹니다. 그때까지 노트북 첫 코드 칸에서 gemini-3.1-flash-lite, kiro, ollama 줄을 골라 씁니다"),
    "month_limit": ("한 달 결제 한도에 닿았습니다", "Gemini 나 로컬 모델을 씁니다"),
    "model": ("모델 이름이 틀렸거나 없어진 모델입니다", "첫 코드 칸에 적힌 이름을 다시 봅니다. labs/.env 의 LLM_MODEL= 뒤에 적은 것이 있으면 비웁니다"),
    "busy": ("회사 쪽 서버가 붐빕니다", "1~2분 뒤에 다시 실행하거나, 더 가벼운 모델(gemini-3.5-flash-lite)로 바꿉니다"),
    "network": ("연결이 안 됩니다", "인터넷(와이파이)을 확인합니다. 로컬 모델이면 Ollama 가 켜져 있는지 봅니다"),
    "other": ("다른 오류입니다", "키를 다시 복사해 넣어 봅니다. 그래도 같으면 노트북 첫 코드 칸에서 kiro 나 ollama 줄을 골라 계속합니다"),
}


def reload_keys() -> None:
    """labs/.env 를 다시 읽는다. 키를 고쳐 저장한 뒤 노트북을 껐다 켜지 않아도 되게, 파일에 적힌 키로 바꾼다."""
    names = [llm.PROVIDERS[n].key_env for n in CLOUD]
    old = {k: os.environ.pop(k, None) for k in names}
    llm.load_env()
    for k, v in old.items():
        if v and not os.environ.get(k):   # 파일에 없으면(환경변수로 직접 넣은 키) 원래 값을 둔다
            os.environ[k] = v


def key_state(provider: str) -> tuple[str, int]:
    """(상태, 길이). 상태는 ok | no_key | bad_text. 키 값은 돌려주지 않는다."""
    key = os.environ.get(llm.PROVIDERS[provider].key_env, "").strip()
    if not key:
        return "no_key", 0
    if not key.isascii() or any(c.isspace() for c in key):
        return "bad_text", len(key)
    return "ok", len(key)


def why(err: Exception) -> str:
    """오류를 FIXES 의 이름 하나로 나눈다."""
    if isinstance(err, llm.LLMConfigError) and err.__cause__:   # 하루 한도: llm.py 가 우리말 안내로 바꿔 올린 것
        err = err.__cause__
    code = getattr(err, "status_code", None)
    text = (str(getattr(getattr(err, "response", None), "text", "")) + " " + str(err)).lower()
    if isinstance(err, llm.LLMConfigError):
        return "no_key"
    if isinstance(err, UnicodeEncodeError):
        return "bad_text"
    if "free_tier_verification_required" in text or "must be verified" in text:
        return "verify"
    if "api_key_is_not_allowed" in text or "insufficient credit" in text:
        return "no_credit"
    if "api_key_is_blocked" in text:
        return "blocked"
    if code == 401 or "api_key_invalid" in text or (code == 400 and ("api key" in text or "auth key" in text)):
        return "wrong_key"
    if code == 429:
        if "usage_limit_exceeded" in text:
            return "month_limit"
        return "day_limit" if llm.is_daily_limit(text) else "minute_limit"
    if code == 403:
        return "blocked"
    if code == 404 or (code == 400 and "model" in text):
        return "model"
    if code and code >= 500:
        return "busy"
    if type(err).__name__ in ("APIConnectionError", "APITimeoutError"):
        return "network"
    return "other"


def check_key(provider: str) -> dict:
    """키로 아주 짧은 질문을 한 번 보내 본다. 기다리거나 되풀이하지 않는다."""
    state, length = key_state(provider)
    row = {"서비스": provider, "키 길이": length, "결과": "", "뜻": "", "할 일": ""}
    code = None
    if state == "ok":
        t0 = time.perf_counter()
        try:
            client, model = llm.get_client(provider)
            # with_options 로 만든 새 연결은 llm.py 의 "기다렸다 다시 보내기"를 거치지 않는다. 한도 오류를 그대로 보려고
            client.with_options(max_retries=0, timeout=60).chat.completions.create(
                model=model, messages=[{"role": "user", "content": "한 문장으로 인사해 줘"}], max_tokens=60)
            row["뜻"] = f"{model}, {time.perf_counter() - t0:.1f}초"
        except Exception as e:  # noqa: BLE001 — 어떤 오류든 까닭으로 바꿔 보여 준다
            state, code = why(e), getattr(e, "status_code", None)
    meaning, fix = FIXES[state]
    row["결과"] = "✅ 성공" if state == "ok" else ("➖ 건너뜀" if state == "no_key" else "❌ 실패")
    row["뜻"] = f"{meaning} ({row['뜻']})" if state == "ok" else meaning + (f" (오류 {code})" if code else "")
    row["할 일"] = fix
    return row


def ask(provider: str, question: str, image: str | Path | None = None, max_tokens: int = 200) -> dict:
    """질문 하나를 보내고 답·걸린 시간·토큰 수를 돌려준다. 안 되면 답 자리에 까닭을 적는다.
    provider 는 "gemini" 나 "kiro:claude-sonnet-5.6" 처럼 적는다."""
    asked, provider = provider, llm.split_name(provider)[0]
    row = {"모델": asked, "초": None, "보낸 토큰": 0, "받은 토큰": 0, "답": "", "ok": False}
    if image and provider not in llm.IMAGE_PROVIDERS:
        return row | {"답": "(이 과정에서는 그림을 보내지 않습니다)"}
    if provider in CLOUD and (state := key_state(provider)[0]) != "ok":
        return row | {"답": f"(건너뜀: {FIXES[state][0]})"}
    if provider in llm.CLI:
        from . import cli_llm
        if no := cli_llm.why_not(provider):
            return row | {"답": f"(건너뜀: {no}. {cli_llm.LOGIN[provider]})"}
    if image and provider == "ollama" and llm.LAB_SERVER:
        return row | {"답": "(건너뜀: 실습 서버의 로컬 모델은 그림 한 장을 읽는 데 4분 넘게 걸립니다)"}
    content = [{"type": "text", "text": question}, llm._image_part(image)] if image else question
    try:
        client, model = llm.get_client(asked)
        t0 = time.perf_counter()
        res = client.chat.completions.create(
            model=model, max_tokens=max_tokens, temperature=0.3,
            messages=[{"role": "system", "content": llm.DEFAULT_SYSTEM}, {"role": "user", "content": content}])
    except Exception as e:  # noqa: BLE001
        kind = why(e)
        if provider in llm.CLI:
            return row | {"답": f"(건너뜀: {e})"}
        if provider == "ollama" and kind != "network":
            return row | {"답": "(건너뜀: 로컬 모델을 아직 받지 않았거나 그림을 못 읽는 모델입니다)"}
        return row | {"답": f"(건너뜀: {FIXES[kind][0]})"}
    used = res.usage
    return row | {"모델": f"{provider} ({model})", "초": round(time.perf_counter() - t0, 1),
                  "보낸 토큰": getattr(used, "prompt_tokens", 0) or 0, "받은 토큰": getattr(used, "completion_tokens", 0) or 0,
                  "답": (res.choices[0].message.content or "").strip(), "ok": True}


if __name__ == "__main__":
    reload_keys()
    for name in CLOUD:
        r = check_key(name)
        print(f"{r['결과']}  {name:8} {r['뜻']}\n      할 일: {r['할 일']}")
