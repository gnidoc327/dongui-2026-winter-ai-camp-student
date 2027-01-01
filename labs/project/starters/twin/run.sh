#!/usr/bin/env bash
# 우리 공장을 켜는 명령 하나. 사람도, 점검도, 도커도 이것으로 켠다.   켜기: bash run.sh   끄기: Ctrl + C
cd "$(dirname "$0")"
export PORT="${PORT:-7860}"
export TWIN_PORT="$PORT" TWIN_HOST="${GRADIO_SERVER_NAME:-127.0.0.1}"
export TWIN_OUT="${TWIN_OUT:-$PWD/fake/power}"                  # 값과 기록이 쌓이는 곳. GitHub에는 올라가지 않는다
export TWIN_CALLS="${TWIN_CALLS:-150}"                          # LLM은 하루에 이만큼만. 내 Gemini 무료 한도(하루 500번)를 나눠 쓴다
uv run python app/report.py &                                   # LLM 리포트를 쓰는 쪽
uv run python app/app.py & APP=$!                               # 값과 화면
trap 'kill $(jobs -p) 2> /dev/null' EXIT; trap exit INT TERM    # 끌 때 둘 다 끈다
wait $APP
