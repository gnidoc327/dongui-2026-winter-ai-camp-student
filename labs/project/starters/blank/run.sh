#!/usr/bin/env bash
# 우리 앱을 켜는 명령 하나. 사람도, 점검도, 도커도 이것으로 켠다.   켜기: bash run.sh   끄기: Ctrl + C
cd "$(dirname "$0")"
export PORT="${PORT:-7860}"
export STREAMLIT_SERVER_ADDRESS="${STREAMLIT_SERVER_ADDRESS:-127.0.0.1}" STREAMLIT_BROWSER_GATHER_USAGE_STATS=false
# 뒤의 두 가지(CORS, Xsrf)는 앞에 1을 붙인 주소로 열어도 화면이 멈추지 않게 하는 설정이다
exec uv run streamlit run app/app.py --server.port "$PORT" --server.headless true --server.enableCORS false --server.enableXsrfProtection false
