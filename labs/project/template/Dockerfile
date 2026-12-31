# 우리 앱을 담는 상자(이미지). compose.yaml 이 이 파일로 만든다. 데이터와 API 키는 넣지 않는다
FROM ghcr.io/astral-sh/uv:python3.12-trixie-slim
RUN useradd -m app && mkdir /app && chown app /app
USER app
WORKDIR /app
# 패키지를 먼저 깐다. 코드만 고쳤을 때는 이 줄을 건너뛰어 빠르다
COPY --chown=app pyproject.toml uv.lock .python-version ./
RUN --mount=type=cache,target=/home/app/.cache/uv,uid=1000,gid=1000 UV_LINK_MODE=copy uv sync --frozen
COPY --chown=app . .
ENV UV_NO_SYNC=1 PYTHONUNBUFFERED=1
CMD ["bash", "run.sh"]
