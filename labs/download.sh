#!/usr/bin/env bash
# 용량이 큰 것을 먼저 내려받습니다 (macOS 터미널 / Windows는 WSL2(Ubuntu) 터미널).
#
#   cd ~/dongui-2026-winter-ai-camp-student/labs
#   bash download.sh
#
# 1일차 2교시에 한 번: Ollama 설치 → 로컬 모델(약 4.5GB). 받는 동안 새 탭에서 다른 설치를 이어서 합니다.
# 1일차 5교시에 한 번 더: Docker 이미지와 화면 패키지 (Docker, Node.js를 설치한 뒤).
# 강사가 USB를 나눠 주면: dongui-usb 폴더를 내 '다운로드' 폴더에 복사한 뒤 같은 명령을 칩니다. 인터넷 대신 거기서 가져옵니다.
# 여러 번 실행해도 됩니다. 받은 것은 건너뛰고, 끊긴 것은 이어서 받습니다.

if [ -z "${BASH_VERSION:-}" ]; then exec bash "$0" "$@"; fi
set -u
cd "$(dirname "$0")" || exit 1

LEFT=0
ok()   { echo "   ✅ $*"; }
todo() { echo "   ⏳ $*"; LEFT=$((LEFT + 1)); }
up()   { curl -fsS -m 3 http://localhost:11434/api/version >/dev/null 2>&1; }

# USB에서 복사한 폴더 찾기
USB=""
for d in /mnt/c/Users/*/Downloads/dongui-usb "${HOME}/Downloads/dongui-usb" /mnt/[d-z]/dongui-usb /Volumes/*/dongui-usb; do
  [ -d "$d/models/blobs" ] && { USB="$d"; echo "USB 자료를 씁니다: $d"; echo; break; }
done

if [ -n "${CODESPACES:-}" ]; then   # 저장 공간(32GB)이 모자라 모델은 필요한 것만 따로 받는다 (stuck-guide.md)
  echo "[1/3] [2/3] Codespaces라서 Ollama와 로컬 모델은 건너뜁니다 (필요한 날 가이드대로 하나씩 받습니다)"
else
echo "[1/3] Ollama (모델을 돌려 주는 프로그램)"
# 설치하다 끊기면(Ctrl+C, 인터넷) 명령만 생기고 속은 비어 있다. 표시 파일이 남아 있으면 처음부터 다시 설치한다
MARK="${HOME}/.ollama-installing"
if [ -f "${MARK}" ] || { ! command -v ollama >/dev/null 2>&1 && ! up; }; then
  if [ "$(uname)" = Darwin ]; then
    if [ -d /Applications/Ollama.app ]; then
      open -a Ollama; sleep 8
    elif [ -n "${USB}" ]; then
      open "${USB}/Ollama.dmg"
      echo "   열린 창에서 Ollama를 Applications로 끌어다 놓고, 한 번 실행한 뒤 이 명령을 다시 치세요."
      exit 1
    else
      open https://ollama.com/download
      echo "   열린 페이지에서 Download manually 를 눌러 Ollama 앱을 설치하고 한 번 실행한 뒤, 이 명령을 다시 치세요."
      exit 1
    fi
  else
    echo "   설치합니다. [sudo] password 가 나오면 Ubuntu 비밀번호를 칩니다(화면에 안 보이는 것이 정상)."
    touch "${MARK}"
    pkill -u "$(id -u)" -x ollama 2>/dev/null   # 반쪽 설치로 켜 둔 것이 있으면 끈다
    command -v zstd >/dev/null 2>&1 || { sudo apt-get update -q && sudo apt-get install -y -q zstd; }
    if ! (
      set -o pipefail
      if [ -n "${USB}" ] && [ "$(uname -m)" = x86_64 ]; then
        # 공식 설치 스크립트가 프로그램 파일만 USB 폴더에서 읽게 한다
        sed "s#https://ollama.com/download#file://${USB// /%20}#g" "${USB}/install.sh" | sh && exit 0
        echo "   USB 자료로 설치하지 못해 인터넷에서 받습니다 (dongui-usb 폴더가 덜 복사됐을 수 있습니다)."
      fi
      curl -fsSL https://ollama.com/install.sh | sh
    ); then
      echo "   ❌ 설치하지 못했습니다. 인터넷(학교 Wi-Fi 로그인)을 확인하고 bash download.sh 를 다시 치세요."; exit 1
    fi
    rm -f "${MARK}"
  fi
fi
# 방금 설치했으면 Ollama가 스스로 켜지는 데 잠깐 걸린다. 기다리지 않고 하나 더 켜면 모델이 다른 폴더에 들어간다
if [ -d /run/systemd/system ] && [ -f /etc/systemd/system/ollama.service ]; then
  for _ in 1 2 3 4 5; do up && break; sleep 1; done
  up || { echo "   Ollama를 켭니다. 비밀번호를 물으면 Ubuntu 비밀번호를 칩니다."; sudo systemctl start ollama; for _ in 1 2 3 4 5 6 7 8 9 10; do up && break; sleep 1; done; }
fi
if ! up; then
  if [ "$(uname)" = Darwin ]; then open -a Ollama 2>/dev/null; else nohup ollama serve >"${HOME}/.ollama-serve.log" 2>&1 & fi
  for _ in $(seq 1 20); do up && break; sleep 1; done
fi
up || { echo "   ❌ Ollama가 켜지지 않습니다. 새 탭에서 'sudo systemctl start ollama'(macOS는 Ollama 앱)를 실행한 뒤 다시 치세요."; exit 1; }
ok "켜짐"

echo "[2/3] 로컬 모델"
has() { curl -fsS -m 5 http://localhost:11434/api/tags | grep -q -e "\"name\":\"$1\"" -e "\"name\":\"$1:latest\""; }
from_usb() {  # 모델 파일을 Ollama 폴더로 복사. 못 하면 인터넷으로 받는다
  local to="${HOME}/.ollama/models" as="" name="${1%%:*}" tag="${1#*:}" m f
  [ "${tag}" = "$1" ] && tag=latest
  m="manifests/registry.ollama.ai/library/${name}"
  [ -n "${USB}" ] && [ -f "${USB}/models/$m/${tag}" ] || return 1
  if pgrep -u ollama -x ollama >/dev/null 2>&1; then to=/usr/share/ollama/.ollama/models; as="sudo"; fi
  echo "   $1 USB 자료에서 복사하는 중"
  $as mkdir -p "$to/blobs" "$to/$m" || return 1
  for f in $(grep -o 'sha256:[0-9a-f]*' "${USB}/models/$m/${tag}" | sort -u | tr : -); do
    # 이름이 내용의 지문이라, 크기가 같은 파일이 이미 있으면 건너뛴다
    [ "$($as wc -c < "${USB}/models/blobs/$f")" = "$($as cat "$to/blobs/$f" 2>/dev/null | wc -c)" ] || $as cp "${USB}/models/blobs/$f" "$to/blobs/$f" || return 1
  done
  $as cp "${USB}/models/$m/${tag}" "$to/$m/${tag}" || return 1
  if [ -n "$as" ]; then sudo chown -R ollama:ollama /usr/share/ollama/.ollama; fi
  has "$1"
}
# 내 사양에 맞는 대화 모델 (common/hardware.py). 읽지 못하면 수업 기본 모델
CHAT="$(python3 -m common.hardware --model 2>/dev/null)"
for m in "${CHAT:-gemma3:4b}" bge-m3; do
  if has "$m"; then ok "$m 있음"
  elif from_usb "$m"; then ok "$m 복사함"
  else
    echo "   $m 받는 중. 이 창은 그대로 두고, 새 탭에서 다음 설치를 이어서 하세요. 노트북 덮개를 닫거나 절전이 되면 멈춥니다."
    if command -v ollama >/dev/null 2>&1; then ollama pull "$m"
    else curl -fsS -N http://localhost:11434/api/pull -d "{\"model\":\"$m\"}" | tail -1 | grep -q '"status":"success"'; fi \
      && ok "$m 받음" || todo "$m 을 다 받지 못했습니다. 다시 실행하면 이어서 받습니다"
  fi
done

fi   # CODESPACES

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
