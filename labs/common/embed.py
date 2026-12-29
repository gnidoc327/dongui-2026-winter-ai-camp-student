"""임베딩(글 → 숫자 벡터)과 문서 나누기.

    from common.embed import embed, cosine, load_chunks
    v = embed(["최대부하 시간대 단가", "요금이 제일 비싼 시간"])   # (2, 1024) 배열
    cosine(v[0], v[1])

임베딩 모델은 둘 중에 고릅니다 (LLM_PROVIDER 와 같은 방법. 둘 다 숫자 1,024개라 DB 표가 같습니다):
    EMBED_PROVIDER=ollama:bge-m3               # 기본. 내 컴퓨터에서 계산. 없으면 터미널에서 ollama pull bge-m3 (약 1.2GB)
    EMBED_PROVIDER=gemini:gemini-embedding-2   # 구글의 컴퓨터에서 계산. GEMINI_API_KEY 가 있어야 하고 무료 등급에서 됩니다

모델이 다르면 벡터끼리 견줄 수 없습니다. 문서를 넣을 때와 찾을 때 같은 모델을 써야 합니다(common/vectordb.py 가 확인합니다).
"""
from __future__ import annotations

import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np

from .llm import _retry_seconds, load_env, split_name

OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")
MODELS = {"ollama": "bge-m3", "gemini": "gemini-embedding-2"}   # 모델 이름을 안 적었을 때 쓰는 것
DIM = 1024   # bge-m3 가 내놓는 개수. Gemini 는 개수를 정할 수 있어 여기에 맞춘다
DOCS = Path(__file__).resolve().parent.parent / "data" / "docs"


class EmbedError(RuntimeError):
    pass


def embed_model(provider: str | None = None) -> str:
    """지금 고른 임베딩 모델을 "ollama:bge-m3" 모양으로."""
    load_env()
    name, model = split_name(provider or os.environ.get("EMBED_PROVIDER") or "ollama")
    if name not in MODELS:
        raise EmbedError(f"EMBED_PROVIDER='{name}'는 지원하지 않습니다. {', '.join(MODELS)} 중 하나를 쓰세요.")
    return f"{name}:{model or MODELS[name]}"


def _post(url: str, body: dict, headers: dict | None = None, timeout: float = 300) -> dict:
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", **(headers or {})})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.load(r)


def _ollama(texts: list[str], model: str) -> list:
    try:
        return _post(f"{OLLAMA_URL}/api/embed", {"model": model, "input": texts})["embeddings"]
    except urllib.error.HTTPError as e:
        if e.code == 413:   # 모델이 한 번에 읽는 길이(2,048토큰)를 넘은 글
            raise EmbedError("글이 너무 깁니다. 3,000자보다 짧게 나눠 넣으세요 (load_chunks 처럼 조각으로)") from e
        raise EmbedError(f"임베딩 모델 '{model}'을 쓸 수 없습니다. 터미널에서 `ollama pull {model}` 실행 ({e})") from e
    except (urllib.error.URLError, OSError) as e:
        raise EmbedError("Ollama에 연결할 수 없습니다. Ollama 앱(macOS)이나 `sudo systemctl start ollama`(WSL)로 켜 주세요.") from e


def _gemini(texts: list[str], model: str) -> list:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        raise EmbedError("GEMINI_API_KEY 가 없습니다. labs/.env 에 키를 넣거나, 임베딩 모델을 ollama:bge-m3 로 고르세요.")
    body = {"requests": [{"model": f"models/{model}", "content": {"parts": [{"text": t}]}, "outputDimensionality": DIM} for t in texts]}
    for n in range(5):
        try:
            res = _post(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:batchEmbedContents", body, {"x-goog-api-key": key}, 60)
            return [e["values"] for e in res["embeddings"]]
        except urllib.error.HTTPError as e:
            text = e.read().decode("utf-8", "replace")
            wait = _retry_seconds(RuntimeError(text)) if e.code == 429 and n < 4 else None
            if wait is None:
                why = "무료 한도를 다 썼습니다. 임베딩 모델을 ollama:bge-m3 로 고르세요" if e.code == 429 else \
                      "키를 확인하세요: labs 폴더의 터미널에서 uv run python -m common.keycheck"
                raise EmbedError(f"Gemini 임베딩을 쓰지 못했습니다 (오류 {e.code}). {why}") from e
            print(f"[안내] gemini 임베딩 무료 한도(1분에 보낼 수 있는 양)에 걸려 {wait:.0f}초 기다렸다가 이어서 합니다.", file=sys.stderr)
            time.sleep(wait)
        except (urllib.error.URLError, OSError) as e:
            raise EmbedError("Gemini에 연결할 수 없습니다. 인터넷이 되는지 보세요.") from e


last_model = ""   # 마지막으로 쓴 모델. 벡터 DB 에 문서와 함께 적어 두고, 찾을 때 같은 모델인지 확인한다


def embed(texts: list[str] | str, batch: int = 32, provider: str | None = None) -> np.ndarray:
    """글 목록을 (개수, 차원) 벡터 배열로. 길이 1로 정규화해서 돌려준다. provider 를 비우면 EMBED_PROVIDER 에 고른 모델."""
    global last_model
    if isinstance(texts, str):
        texts = [texts]
    last_model = embed_model(provider)
    name, model = split_name(last_model)
    call = _gemini if name == "gemini" else _ollama
    out = []
    for i in range(0, len(texts), batch):
        out.extend(call(texts[i:i + batch], model))
    v = np.array(out, dtype=np.float32)
    return v / np.linalg.norm(v, axis=1, keepdims=True)


def cosine(a: np.ndarray, b: np.ndarray) -> float:
    """두 벡터의 코사인 유사도 (-1 ~ 1, 클수록 뜻이 비슷)."""
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))


def split_markdown(text: str, max_chars: int = 600) -> list[tuple[str, str]]:
    """마크다운을 '## 제목' 단위로 나누고, 너무 길면 문단 단위로 한 번 더 자른다. [(제목, 본문)]"""
    title = re.search(r"^# (.+)$", text, re.M)
    doc_title = title.group(1).strip() if title else ""
    parts = re.split(r"^## ", text, flags=re.M)
    chunks = []
    for part in parts[1:]:
        head, _, body = part.partition("\n")
        head = f"{doc_title} > {head.strip()}"
        body = body.strip()
        buf = ""
        for para in re.split(r"\n\s*\n", body):
            if buf and len(buf) + len(para) > max_chars:
                chunks.append((head, buf.strip()))
                buf = ""
            buf += para + "\n\n"
        if buf.strip():
            chunks.append((head, buf.strip()))
    return chunks


def load_chunks(folder: Path = DOCS, max_chars: int = 600) -> list[dict]:
    """수업 문서 폴더의 모든 .md 를 나눠 [{source, title, text}] 로."""
    rows = []
    for f in sorted(Path(folder).glob("*.md")):
        for title, body in split_markdown(f.read_text(encoding="utf-8"), max_chars):
            rows.append({"source": f.name, "title": title, "text": body})
    return rows
