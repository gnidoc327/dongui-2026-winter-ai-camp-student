"""Kiro CLI와 Claude Code를 LLM처럼 부르기.

Gemini 무료 한도를 다 썼을 때, 로그인해 둔 Kiro나 Claude 구독으로 실습과 프로젝트를 이어서 합니다.
질문을 보낼 때마다 kiro-cli(또는 claude)를 한 번 켜서 답만 받고 끕니다. 그래서 답 하나에 Kiro는 10초쯤 걸립니다.

노트북과 예제에서: labs/.env 에 LLM_PROVIDER=kiro 또는 LLM_PROVIDER=claude (common/llm.py 가 이 파일을 부릅니다)
다른 프로그램에서: 아래처럼 켜 두면 Ollama처럼 주소로 부릅니다 (끄기: Ctrl+C)

    uv run python -m common.cli_llm        # http://localhost:11435/v1

모델 이름은 kiro, claude 입니다. 다른 모델을 쓰려면 kiro:claude-opus-5.5, claude:opus 처럼 적습니다.

주의
- 내 구독을 내가 쓰는 길입니다. 남에게 여는 서비스의 뒤에 붙이지 않습니다. 그래서 이 컴퓨터 안에서만 열립니다.
- 답 길이(max_tokens)와 temperature 는 듣지 않습니다.
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import re
import shutil
import subprocess
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from types import SimpleNamespace

from .llm import LLMConfigError

PORT = 11435   # Ollama(11434) 바로 옆
DEFAULTS = {"kiro": "claude-sonnet-5.6", "claude": "sonnet"}   # 크레딧을 아끼려면 kiro:claude-haiku-5.5 처럼 가벼운 모델을 적는다
EXE = {"kiro": "kiro-cli", "claude": "claude"}
LOGIN = {"kiro": "터미널의 labs 폴더에서 bash kiro-login.sh 를 치고 로그인하세요",
         "claude": "터미널에서 claude 를 켜고 로그인하세요 (묻지 않으면 /login)"}
_slots = threading.BoundedSemaphore(2)   # 한꺼번에 여러 개를 켜면 메모리가 모자란다


def _exe(name: str) -> str | None:
    """노트북에서는 PATH 에 ~/.local/bin 이 없을 수 있어 그 자리도 본다."""
    home = Path.home() / ".local" / "bin" / EXE[name]
    return shutil.which(EXE[name]) or (str(home) if home.is_file() else None)


def _env() -> dict:
    # Claude Code 안에서 실습 코드를 돌려도 claude 를 또 켤 수 있게
    return {k: v for k, v in os.environ.items() if k not in ("CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT")}


def why_not(name: str) -> str | None:
    """지금 쓸 수 없으면 까닭을, 쓸 수 있으면 None 을 돌려준다. LLM을 부르지는 않는다."""
    exe = _exe(name)
    if not exe:
        return f"{EXE[name]} 가 설치되어 있지 않습니다"
    try:
        r = subprocess.run([exe, *(["whoami"] if name == "kiro" else ["auth", "status"])],
                           stdin=subprocess.DEVNULL, capture_output=True, timeout=20, env=_env())
    except (OSError, subprocess.TimeoutExpired):
        return f"{EXE[name]} 가 켜지지 않습니다"
    return None if r.returncode == 0 else f"{name} 에 로그인하지 않았습니다"


def _flatten(messages: list[dict]) -> tuple[str, str, list[bytes]]:
    """OpenAI 모양의 대화를 (역할과 규칙, 질문 글, 그림들)로 바꾼다."""
    system, talk, images = [], [], []
    for m in messages:
        c = m.get("content") or ""
        if isinstance(c, list):
            for part in c:
                if part.get("type") == "image_url":
                    head, _, data = part["image_url"]["url"].partition(",")
                    if not head.startswith("data:"):
                        raise LLMConfigError("그림은 인터넷 주소가 아니라 파일 내용으로 보내야 합니다")
                    images.append(base64.b64decode(data))
            c = "\n".join(part.get("text", "") for part in c if part.get("type") == "text")
        if m.get("role") in ("system", "developer"):
            system.append(c)
        else:
            talk.append((m.get("role"), c))
    prompt = talk[-1][1] if talk else ""
    if len(talk) > 1:   # 한 번 묻고 끝나는 방식이라, 앞의 대화는 글로 적어 함께 보낸다
        before = "\n\n".join(f"{'사용자' if r == 'user' else '나'}: {t}" for r, t in talk[:-1])
        prompt = f"지금까지의 대화입니다.\n\n{before}\n\n이번 질문입니다. 답만 쓰세요.\n\n{prompt}"
    return "\n\n".join(s for s in system if s) or "당신은 질문에 바로 답하는 조수입니다.", prompt, images


def _kiro_text(out: str) -> str | None:
    """stream-json 출력에서 답만 꺼낸다."""
    parts, end = [], {}
    for line in out.splitlines():
        try:
            e = json.loads(line)
        except ValueError:
            continue
        d = e.get("data") or {}
        if e.get("type") == "runFinished":
            end = d
        u = d.get("update") or {}
        if u.get("sessionUpdate") == "agent_message_chunk":
            parts.append((u.get("content") or {}).get("text", ""))
    text = end.get("finalText") if end.get("finalText") and not end.get("finalTextTruncated") else "".join(parts)
    return text if end.get("status") == "success" and text else None


def _fail(name: str, model: str, text: str):
    text = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]", "", text).strip()
    low = text.lower()
    if re.search(r"not logged in|log in with|/login", low):
        raise LLMConfigError(f"{name} 에 로그인하지 않았습니다. {LOGIN[name]}.")
    if re.search(r"model.{0,80}(not available|not exist|not found)", low):
        names = "kiro-cli chat --list-models" if name == "kiro" else "haiku, sonnet, opus"
        raise LLMConfigError(f"'{model}' 이라는 모델이 없습니다. 노트북 첫 코드 칸(예제는 labs/.env)에 적힌 이름을 고치세요. 쓸 수 있는 이름: {names}")
    if "unexpected argument" in low or "unknown option" in low:
        raise LLMConfigError(f"{EXE[name]} 가 오래된 버전입니다. 터미널에서 {EXE[name]} update 를 치세요.")
    if re.search(r"limit|quota|credit", low):
        raise LLMConfigError(f"{name} 구독의 한도를 다 쓴 것 같습니다. 노트북 첫 코드 칸(예제는 labs/.env)에서 다른 모델을 고르세요. (받은 글: {text[-200:]})")
    raise RuntimeError(f"{name} 가 답하지 못했습니다: {text[-300:] or '받은 글이 없습니다'}")


def ask(name: str, messages: list[dict], model: str | None = None, timeout: float = 300) -> tuple[str, dict | None]:
    """대화를 보내고 (답, 쓴 토큰)을 돌려준다. Kiro 는 토큰 수를 알려 주지 않아 None 이다."""
    exe, model = _exe(name), model or DEFAULTS[name]
    if not exe:
        raise LLMConfigError(f"{EXE[name]} 가 설치되어 있지 않습니다. {LOGIN[name]}.")
    system, prompt, images = _flatten(messages)
    if images and name == "kiro" and not re.match(r"auto|claude|gpt|grok", model):
        model = DEFAULTS["kiro"]   # deepseek, qwen, glm, minimax 는 그림을 못 읽는다. 그림이 있는 질문만 기본 모델이 답한다
    with _slots, tempfile.TemporaryDirectory(prefix="cli-llm-") as d:   # 빈 폴더에서 돌려 실습 파일을 읽거나 고치지 못하게 한다
        files = [f"image{i}.png" for i in range(1, len(images) + 1)]
        for f, data in zip(files, images):
            Path(d, f).write_bytes(data)
        if files:
            prompt = f"먼저 이 폴더의 {', '.join(files)} 파일을 열어 봅니다. 파일 이야기는 하지 말고 답만 씁니다.\n\n{prompt}"
        if name == "kiro":   # 도구가 없는(그림이 있으면 읽기만 되는) 에이전트를 그 폴더에 잠깐 만든다
            agents = Path(d, ".kiro", "agents")
            agents.mkdir(parents=True)
            (agents / "llm.json").write_text(json.dumps({"name": "llm", "description": "answer only", "prompt": system,
                                                         "tools": ["read"] if files else []}, ensure_ascii=False), encoding="utf-8")
            cmd = [exe, "chat", "--no-interactive", "--agent", "llm", "--model", model, "--output-format", "stream-json",
                   "--trust-tools=" + ("read_file,fs_read" if files else "")]
        else:
            cmd = [exe, "-p", "--model", model, "--system-prompt", system, "--output-format", "json", "--no-session-persistence",
                   "--setting-sources", "", "--strict-mcp-config", "--tools", "Read" if files else "", *(["--allowedTools", "Read"] if files else [])]
        try:
            r = subprocess.run(cmd, input=prompt, capture_output=True, text=True, encoding="utf-8", errors="replace", cwd=d, env=_env(), timeout=timeout)
        except subprocess.TimeoutExpired:
            raise RuntimeError(f"{name} 가 {timeout:.0f}초 동안 답하지 않았습니다. 잠시 뒤 다시 하세요") from None
    if name == "kiro":
        text = _kiro_text(r.stdout)
        return (text.strip(), None) if text else _fail(name, model, r.stderr or r.stdout)
    try:
        res = json.loads(r.stdout)
    except ValueError:
        return _fail(name, model, r.stderr or r.stdout)
    if res.get("is_error"):
        return _fail(name, model, str(res.get("result")))
    u = res.get("usage") or {}
    sent, got = sum(u.get(k) or 0 for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens")), u.get("output_tokens") or 0
    return str(res.get("result") or "").strip(), {"prompt_tokens": sent, "completion_tokens": got, "total_tokens": sent + got}


class Client:
    """openai.OpenAI 와 같은 모양으로 부르게 해 주는 껍데기. client.chat.completions.create(...) 만 됩니다."""

    def __init__(self, name: str):
        self.name = name
        self.chat = SimpleNamespace(completions=SimpleNamespace(create=self._create))

    def with_options(self, **_) -> "Client":
        return self

    def _create(self, *, messages: list[dict], model: str | None = None, **_):   # max_tokens, temperature 는 받아도 쓰지 못한다
        text, used = ask(self.name, messages, model)
        return SimpleNamespace(model=model, usage=used and SimpleNamespace(**used), choices=[SimpleNamespace(
            index=0, finish_reason="stop", message=SimpleNamespace(role="assistant", content=text))])


# ---------------------------------------------------------------------------
# 켜 두고 주소로 부르기 (OpenAI, Ollama 와 같은 모양)

class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def _send(self, code: int, body: dict | bytes, kind: str = "application/json; charset=utf-8") -> None:
        data = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _error(self, code: int, text: str) -> None:
        self._send(code, {"error": {"message": text, "type": "cli_llm", "code": code}})

    def do_GET(self) -> None:
        if self.path == "/v1/models":
            self._send(200, {"object": "list", "data": [{"id": n, "object": "model", "owned_by": n} for n in DEFAULTS]})
        elif self.path == "/api/tags":
            self._send(200, {"models": [{"name": n, "model": n} for n in DEFAULTS]})
        elif self.path in ("/", "/api/version"):
            self._send(200, {"version": "cli_llm"})
        else:
            self._error(404, "없는 주소입니다")

    def do_POST(self) -> None:
        raw = self.rfile.read(int(self.headers.get("Content-Length") or 0))
        # 아래 두 가지는 다른 웹 페이지가 내 구독을 몰래 부르지 못하게 하는 것
        if (self.headers.get("Host") or "").rsplit(":", 1)[0] not in ("localhost", "127.0.0.1"):
            return self._error(403, "이 컴퓨터 안에서 localhost 로만 부를 수 있습니다")
        if not (self.headers.get("Content-Type") or "").startswith("application/json"):
            return self._error(415, "Content-Type 은 application/json 이어야 합니다")
        try:
            req = json.loads(raw)
        except ValueError:
            return self._error(400, "JSON 이 아닙니다")
        name, _, model = str(req.get("model") or "").partition(":")
        if name not in DEFAULTS:
            return self._error(404, f"model '{name}' not found. 모델 이름은 kiro 나 claude 로 시작합니다")
        if self.path == "/api/show":   # 4일차 서비스가 도구를 부를 줄 아는 모델인지 물어보는 곳. 글만 답한다
            return self._send(200, {"capabilities": ["completion"]})
        if self.path != "/v1/chat/completions":
            return self._error(404, "없는 주소입니다")
        try:
            text, used = ask(name, req.get("messages") or [], model or None)
        except LLMConfigError as e:
            return self._error(400, str(e))
        except Exception as e:  # noqa: BLE001 - 까닭을 그대로 돌려준다
            return self._error(500, str(e))
        base = {"id": f"cli-{time.time_ns()}", "created": int(time.time()), "model": req["model"]}
        used = used or {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0}
        if not req.get("stream"):
            return self._send(200, base | {"object": "chat.completion", "usage": used, "choices": [
                {"index": 0, "finish_reason": "stop", "message": {"role": "assistant", "content": text}}]})
        base["object"] = "chat.completion.chunk"
        chunks = [base | {"choices": [{"index": 0, "delta": {"role": "assistant", "content": text}, "finish_reason": None}]},
                  base | {"choices": [{"index": 0, "delta": {}, "finish_reason": "stop"}], "usage": used}]
        body = "".join(f"data: {json.dumps(c, ensure_ascii=False)}\n\n" for c in chunks) + "data: [DONE]\n\n"
        self._send(200, body.encode(), "text/event-stream; charset=utf-8")

    def log_message(self, fmt: str, *args) -> None:
        print(time.strftime("%H:%M:%S"), fmt % args, flush=True)


def main() -> int:
    ap = argparse.ArgumentParser(description="Kiro CLI와 Claude Code를 Ollama처럼 주소로 부르게 켜 두기")
    ap.add_argument("--port", type=int, default=PORT)
    port = ap.parse_args().port
    try:
        server = ThreadingHTTPServer(("127.0.0.1", port), Handler)   # 이 컴퓨터 안에서만 열린다
    except OSError:
        print(f"{port} 포트를 이미 쓰고 있습니다. 벌써 켜져 있으면 그대로 쓰면 됩니다: http://localhost:{port}/v1")
        return 1
    print(f"켰습니다: http://localhost:{port}/v1   모델 이름: {', '.join(DEFAULTS)}   끄기: Ctrl+C", flush=True)
    for name in DEFAULTS:
        no = why_not(name)
        print(f"  {name:7}{no + '. ' + LOGIN[name] if no else '쓸 수 있습니다'}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n껐습니다")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
