#!/usr/bin/env bash
# 우리 앱을 켜는 명령 하나. 사람도, 점검도, 도커도 이것으로 켠다.   켜기: bash run.sh   끄기: Ctrl + C
cd "$(dirname "$0")"
export PORT="${PORT:-7860}"
export GRADIO_SERVER_PORT="$PORT"
exec uv run python app/app.py
