#!/usr/bin/env bash
# 용량이 큰 것을 먼저 내려받습니다 (macOS 터미널 / Windows는 Ubuntu(WSL2) 창).
#
#   cd ~/dongui-2026-winter-ai-camp-student/labs
#   bash download.sh
#
# 1일차 2교시에 한 번: Ollama 설치 → 로컬 모델(약 4.5GB). 받는 동안 새 탭에서 다른 설치를 이어서 합니다.
# 1일차 5교시에 한 번 더: Docker 이미지와 화면 패키지 (Docker, Node.js를 설치한 뒤).
# 여러 번 실행해도 됩니다. 받은 것은 건너뛰고, 끊긴 것은 이어서 받습니다.

if [ -z "${BASH_VERSION:-}" ]; then exec bash "$0" "$@"; fi
set -u
cd "$(dirname "$0")" || exit 1

LEFT=0
ok()   { echo "   ✅ $*"; }
todo() { echo "   ⏳ $*"; LEFT=$((LEFT + 1)); }
up()   { curl -fsS -m 3 http://localhost:11434/api/version >/dev/null 2>&1; }

echo "[1/3] Ollama (모델을 돌려 주는 프로그램)"
if ! command -v ollama >/dev/null 2>&1 && ! up; then
  if [ "$(uname)" = Darwin ]; then
    if [ -d /Applications/Ollama.app ]; then
      open -a Ollama; sleep 8
    else
      open https://ollama.com/download
      echo "   열린 페이지에서 Download manually 를 눌러 Ollama 앱을 설치하고 한 번 실행한 뒤, 이 명령을 다시 치세요."
      exit 1
    fi
  else
    echo "   설치합니다. [sudo] password 가 나오면 Ubuntu 비밀번호를 칩니다(화면에 안 보이는 것이 정상)."
    command -v zstd >/dev/null 2>&1 || { sudo apt-get update -q && sudo apt-get install -y -q zstd; }
    curl -fsSL https://ollama.com/install.sh | sh || { echo "   ❌ 설치하지 못했습니다. 인터넷을 확인하고 다시 실행하세요."; exit 1; }
  fi
fi
if ! up; then
  if [ "$(uname)" = Darwin ]; then open -a Ollama 2>/dev/null; else nohup ollama serve >"${HOME}/.ollama-serve.log" 2>&1 & fi
  for _ in $(seq 1 20); do up && break; sleep 1; done
fi
up || { echo "   ❌ Ollama가 켜지지 않습니다. 새 탭에서 'ollama serve'(macOS는 Ollama 앱)를 실행한 뒤 다시 치세요."; exit 1; }
ok "켜짐"

echo "[2/3] 로컬 모델"
# 내 사양에 맞는 대화 모델 (common/hardware.py). 읽지 못하면 수업 기본 모델
CHAT="$(python3 -m common.hardware --model 2>/dev/null)"
for m in "${CHAT:-gemma3:4b}" bge-m3; do
  if curl -fsS -m 5 http://localhost:11434/api/tags | grep -q -e "\"name\":\"$m\"" -e "\"name\":\"$m:latest\""; then
    ok "$m 있음"
  else
    echo "   $m 받는 중. 이 창은 그대로 두고, 새 탭에서 다음 설치를 이어서 하세요. 노트북 덮개를 닫거나 절전이 되면 멈춥니다."
    if command -v ollama >/dev/null 2>&1; then ollama pull "$m"
    else curl -fsS -N http://localhost:11434/api/pull -d "{\"model\":\"$m\"}" | tail -1 | grep -q '"status":"success"'; fi \
      && ok "$m 받음" || todo "$m 을 다 받지 못했습니다. 다시 실행하면 이어서 받습니다"
  fi
done

echo "[3/3] 3·4일차에 쓸 것"
if docker info >/dev/null 2>&1; then
  pulled=1
  for i in $(sed -nE 's/^ *image: *([^ ]+).*/\1/p' day3/docker-compose.yml day4/docker-compose.yml | sort -u); do
    docker image inspect "$i" >/dev/null 2>&1 || docker pull "$i" || pulled=
  done
  # 4일차 예측 서버의 바탕. 모델 파일을 넣기 전 단계까지만 미리 만들어 두면 4일차에는 몇 초면 된다
  sed '/^COPY app.py/,$d' day4/lambda/Dockerfile | docker build -q -f - day4/lambda >/dev/null || pulled=
  [ -n "${pulled}" ] && ok "Docker 이미지 받음" || todo "Docker 이미지를 다 받지 못했습니다. 다시 실행하세요"
else
  todo "Docker 이미지: Docker를 설치하고 켠 뒤 다시 실행하면 받습니다 (1일차 5교시)"
fi
if [ -d day4/service/node_modules ]; then ok "화면 패키지 있음"
elif command -v npm >/dev/null 2>&1; then
  (cd day4/service && npm install --no-fund --no-audit) && ok "화면 패키지 받음" || todo "화면 패키지를 받지 못했습니다. 다시 실행하세요"
else
  todo "화면 패키지: Node.js를 설치한 뒤 다시 실행하면 받습니다 (1일차 5교시)"
fi

echo
if [ "${LEFT}" -eq 0 ]; then echo "✅ 내려받기 끝. 5일 동안 쓸 큰 파일을 모두 받았습니다."
else echo "남은 것 ${LEFT}개. 위의 ⏳ 줄을 보고 나중에 bash download.sh 를 한 번 더 실행하세요."; fi
