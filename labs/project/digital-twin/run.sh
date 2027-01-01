#!/usr/bin/env bash
# 디지털트윈 켜기: 값과 화면(app.py), LLM 리포트(report.py)를 함께.   켜기: bash project/digital-twin/run.sh   끄기: Ctrl + C
cd "$(dirname "$0")"
export TWIN_CALLS="${TWIN_CALLS:-150}"                          # LLM은 하루에 이만큼만. 내 Gemini 무료 한도(하루 500번)를 나눠 쓴다
uv run python report.py &
uv run python app.py & APP=$!
trap 'kill $(jobs -p) 2> /dev/null' EXIT; trap exit INT TERM    # 끌 때 둘 다 끈다
wait $APP
