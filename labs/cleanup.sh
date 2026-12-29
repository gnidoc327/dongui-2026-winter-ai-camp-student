#!/usr/bin/env bash
# 실습으로 켜진 것을 끕니다. 발표(1/15)가 끝난 뒤에는 수업에서 만든 Docker 데이터까지 지울 수 있습니다.
# (macOS 터미널 / Windows는 WSL2(Ubuntu) 터미널)
#
#   cd ~/dongui-2026-winter-ai-camp-student/labs
#   bash cleanup.sh            # 끄기: 수업이 끝날 때마다. DB 데이터·이미지는 그대로 둡니다
#   bash cleanup.sh --status   # 보기만: 무엇이 켜져 있고 무엇이 남아 있는지
#   bash cleanup.sh --delete   # 끄고 지우기: 발표(1/15)가 끝난 뒤. 수업용 Docker 볼륨·이미지를 지웁니다 (먼저 물어봄)
#
# 건드리지 않는 것: 실습 폴더와 내 파일, .env 의 키, Ollama 모델, 인터넷에 올린 것(Vercel·GitHub).
# 이것들은 정리 가이드(guides/cleanup-guide.md)를 보고 직접 합니다.

# sh·zsh로 실행해도 bash로 다시 실행한다
if [ -z "${BASH_VERSION:-}" ]; then exec bash "$0" "$@"; fi

set -u
cd "$(dirname "$0")" || exit 1

MODE="stop"; YES=0
for a in "$@"; do
  case "$a" in
    --status) MODE="status" ;;
    --delete) MODE="delete" ;;
    --yes|-y) YES=1 ;;
    -h|--help) sed -n '2,11p' "$(basename "$0")" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "모르는 옵션: $a   (쓸 수 있는 것: --status, --delete)"; exit 2 ;;
  esac
done

if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
  G=$'\033[32m'; Y=$'\033[33m'; B=$'\033[1m'; N=$'\033[0m'
else
  G=""; Y=""; B=""; N=""
fi
title() { echo ""; echo "${B}$*${N}"; }
ok()   { echo "   ${G}✅${N} $*"; }
warn() { echo "   ${Y}⚠️  $*${N}"; }
info() { echo "      $*"; }

# 수업에서 만드는 Docker 것들 (이 이름에 해당하는 것만 건드린다)
CLASS_CONTAINERS='^(day3-|day4-|floci$|floci-aws-)'
CLASS_VOLUMES='day3_pgdata|day4_pgdata|floci-aws-ecr-registry-data'
CLASS_NETWORKS='^(day3_default|day4_default)$'
CLASS_IMAGES='^(pgvector/pgvector|floci/floci|registry|hello-world|public\.ecr\.aws/lambda/python|power-predict(-[a-z0-9-]+)?):|/power-predict(-[a-z0-9-]+)?:'
ANON='^[0-9a-f]{64}$'     # 이름 없는 볼륨 (Floci 컨테이너가 만들 때마다 하나씩 생긴다)

DOCKER="none"   # on / off / denied / none
if command -v docker >/dev/null 2>&1; then
  if docker info >/dev/null 2>&1; then DOCKER="on"
  elif docker info 2>&1 | grep -qi "permission denied"; then DOCKER="denied"
  else DOCKER="off"; fi
fi

containers() { docker ps -a --format '{{.Names}}' 2>/dev/null | grep -E "$CLASS_CONTAINERS" || true; }
volumes()    { docker volume ls -q 2>/dev/null | grep -E "^($CLASS_VOLUMES)\$" || true; }
anon_free()  { docker volume ls -q --filter dangling=true 2>/dev/null | grep -E "$ANON" || true; }
images()     { docker images --format '{{.Repository}}:{{.Tag}}' 2>/dev/null | grep -E "$CLASS_IMAGES" || true; }
count()      { if [ -z "$1" ]; then echo 0; else echo "$1" | wc -l | tr -d ' '; fi; }
port_open()  { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }

# ---------------------------------------------------------------------------
stop_docker() {   # $1: 볼륨까지 지우려면 "-v"
  local d c names anon=""
  # 끄기 전에, 수업 컨테이너에 붙은 이름 없는 볼륨을 적어 둔다 (compose down 은 이것을 남긴다)
  for c in $(containers); do
    anon="$anon $(docker inspect "$c" --format '{{range .Mounts}}{{if eq .Type "volume"}}{{println .Name}}{{end}}{{end}}' 2>/dev/null | grep -E "$ANON" || true)"
  done
  for d in day3 day4; do
    [ -f "$d/docker-compose.yml" ] || continue
    if [ -n "${1:-}" ] || [ -n "$(cd "$d" && docker compose ps -aq 2>/dev/null)" ]; then
      if (cd "$d" && docker compose down ${1:-} >/dev/null 2>&1); then
        if [ -n "${1:-}" ]; then ok "${d#day}일차 컨테이너와 볼륨 지움 (labs/$d)"; else ok "${d#day}일차 컨테이너 끔 (labs/$d)"; fi
      fi
    fi
  done
  # Floci 가 따로 띄운 컨테이너(이미지 저장소, 함수 실행)는 compose down 으로 꺼지지 않는다
  names="$(docker ps -a --format '{{.Names}}' 2>/dev/null | grep -E '^floci-aws-' || true)"
  if [ -n "$names" ]; then
    # shellcheck disable=SC2086
    docker rm -f $names >/dev/null 2>&1 && ok "Floci 가 따로 띄운 컨테이너 끔: $(echo $names)"
  fi
  for d in $(docker network ls --format '{{.Name}}' 2>/dev/null | grep -E "$CLASS_NETWORKS" || true); do
    docker network rm "$d" >/dev/null 2>&1 || true
  done
  for d in $anon; do docker volume rm "$d" >/dev/null 2>&1 || true; done
}

stop_ollama() {
  command -v ollama >/dev/null 2>&1 || return 0
  local m
  for m in $(ollama ps 2>/dev/null | awk 'NR>1 && $1!="" {print $1}'); do
    ollama stop "$m" >/dev/null 2>&1 && ok "Ollama 모델을 메모리에서 내림: $m"
  done
}

# ---------------------------------------------------------------------------
report() {
  local c v a i p on=0 line
  title "아직 켜져 있는 것"
  if port_open 8888; then on=1; warn "JupyterLab (8888)"; info "노트북을 저장하고, JupyterLab을 켠 창에서 Ctrl+C 를 두 번 누릅니다."; fi
  if port_open 3000; then on=1; warn "4일차 서비스 (3000, npm run dev)"; info "그 창에서 Ctrl+C."; fi
  for p in 7860 7861 7862 7863; do
    if port_open "$p"; then on=1; warn "Gradio 앱 ($p)"; info "그 앱을 켠 창에서 Ctrl+C (노트북에서 켰다면 JupyterLab을 끄면 같이 꺼집니다)."; fi
  done
  if [ "$DOCKER" = "on" ]; then
    c="$(containers)"
    if [ -n "$c" ]; then on=1; warn "수업용 Docker 컨테이너 $(count "$c")개: $(echo $c)"; info "끄기: bash cleanup.sh"; fi
    on=1; warn "Docker Desktop"
    info "오늘 더 안 쓰면 종료합니다: 고래 아이콘(Windows는 작업 표시줄 오른쪽 아래, macOS는 메뉴 막대) → Quit Docker Desktop"
  fi
  if command -v ollama >/dev/null 2>&1; then
    line="$(ollama ps 2>/dev/null | awk 'NR>1 && $1!="" {print $1}' | tr '\n' ' ')"
    if [ -n "$line" ]; then on=1; warn "Ollama 모델이 메모리에 올라와 있음: $line"; info "그냥 둬도 5분쯤 뒤에 저절로 내려갑니다. 바로 내리려면 bash cleanup.sh"; fi
  fi
  [ "$on" = 0 ] && ok "없습니다."
  if grep -qi microsoft /proc/version 2>/dev/null; then
    info "(Windows) 메모리를 바로 돌려받으려면 Docker Desktop을 종료한 뒤 PowerShell에서 wsl --shutdown (WSL2 터미널이 모두 닫힙니다)."
  fi

  title "노트북에 남아 있는 수업용 Docker 데이터"
  case "$DOCKER" in
    none)   info "Docker 명령이 없습니다. (Windows는 Docker Desktop이 꺼져 있으면 이렇게 나옵니다. 켜고 다시 실행하면 보입니다.)"; return ;;
    off)    info "Docker Desktop이 꺼져 있어 볼 수 없습니다. 켜고 다시 실행하면 보입니다."; return ;;
    denied) info "Docker 권한이 없습니다. WSL2(Ubuntu) 터미널을 모두 닫고 새로 열어 다시 실행하세요."; return ;;
  esac
  v="$(volumes)"; a="$(anon_free)"; i="$(images)"
  if [ -z "$v$a$i" ]; then ok "없습니다."; return; fi
  if [ -n "$v" ]; then
    echo "   볼륨 $(count "$v")개 (DB 데이터 등. 컨테이너를 꺼도 남습니다)"
    docker system df -v --format '{{range .Volumes}}{{.Name}} {{.Size}}{{println}}{{end}}' 2>/dev/null \
      | grep -E "^($CLASS_VOLUMES) " | while read -r c p; do info "$c  $p"; done
  fi
  [ -n "$a" ] && echo "   이름 없는 볼륨 $(count "$a")개 (쓰는 컨테이너 없음. 거의 빈 것)"
  if [ -n "$i" ]; then
    echo "   이미지 $(count "$i")개 (같은 내용을 나눠 쓰므로 실제 용량은 합보다 작습니다)"
    docker images --format '{{.Repository}}:{{.Tag}}  {{.Size}}' 2>/dev/null | grep -E "$CLASS_IMAGES" | while read -r line; do info "$line"; done
  fi
  [ "$MODE" != "delete" ] && info "발표(1/15)가 끝난 뒤 지우려면: bash cleanup.sh --delete"
}

# ---------------------------------------------------------------------------
delete_all() {
  local v a i x left
  v="$(volumes)"; a="$(anon_free)"; i="$(images)"
  title "지울 것 (수업에서 만든 Docker 데이터)"
  info "볼륨 $(count "$v")개: $(echo ${v:-없음})"
  info "이름 없는 볼륨 $(count "$a")개 (쓰는 컨테이너가 없는 것 전부)"
  info "이미지 $(count "$i")개 (pgvector, floci, registry, power-predict, Lambda 바탕 이미지, hello-world)"
  info "이미지 만들 때 생긴 캐시 (쓰지 않는 것 전부)"
  title "지우지 않는 것"
  info "실습 폴더와 내 파일, .env 의 키, Ollama 모델, 수업과 상관없는 Docker 이미지·이름 있는 볼륨"
  info "인터넷에 올린 것(Vercel·GitHub) → 정리 가이드(guides/cleanup-guide.md) 2절을 보고 직접"
  echo ""
  echo "   지우고 나서 3·4일차 실습을 다시 하려면 이미지를 다시 받고(1~2GB) DB에 데이터를 다시 넣어야 합니다."
  echo "   팀 프로젝트에서 내 노트북의 DB·Floci를 쓰고 있다면 발표(1/15) 뒤에 하세요."
  if [ "$YES" != 1 ]; then
    if [ ! -t 0 ]; then echo "   (물어볼 수 없는 환경입니다. 정말 지우려면 --yes 를 붙이세요)"; exit 1; fi
    read -r -p "   지울까요? [y/N] " x
    case "$x" in y|Y|yes|YES) ;; *) echo "   지우지 않았습니다."; exit 0 ;; esac
  fi
  title "지우는 중"
  stop_docker -v
  for x in $(volumes); do docker volume rm "$x" >/dev/null 2>&1 || true; done
  docker volume prune -f >/dev/null 2>&1 || true          # 이름 없는 볼륨 중 쓰지 않는 것
  for x in $(images); do docker rmi "$x" >/dev/null 2>&1 || true; done
  docker image prune -f >/dev/null 2>&1 || true            # 이름표가 떨어진 이미지
  docker builder prune -f >/dev/null 2>&1 || true          # 빌드 캐시
  left="$(containers)$(volumes)$(images)"
  if [ -z "$left" ]; then ok "수업용 Docker 컨테이너·볼륨·이미지를 모두 지웠습니다."
  else warn "지우지 못한 것이 있습니다 (아래 목록). Docker Desktop을 껐다 켠 뒤 다시 실행하세요."; fi
}

# ---------------------------------------------------------------------------
case "$MODE" in
  stop)
    title "끄기 (지우는 것 없음: DB 데이터·이미지는 그대로)"
    case "$DOCKER" in
      on)     stop_docker ""; [ -z "$(containers)" ] && ok "수업용 Docker 컨테이너가 모두 꺼졌습니다." ;;
      denied) warn "Docker 권한이 없어 컨테이너를 끄지 못했습니다. WSL2(Ubuntu) 터미널을 모두 닫고 새로 열어 다시 실행하세요." ;;
      *)      ok "Docker가 꺼져 있습니다 (컨테이너도 꺼져 있습니다)." ;;
    esac
    stop_ollama
    ;;
  delete)
    if [ "$DOCKER" != "on" ]; then
      echo "Docker Desktop이 꺼져 있으면 지울 수 없습니다. Docker Desktop을 켜고 다시 실행하세요."
      [ "$DOCKER" = "denied" ] && echo "(권한 오류라면 WSL2 터미널을 모두 닫고 새로 엽니다.)"
      exit 1
    fi
    delete_all
    stop_ollama
    ;;
esac
report
if [ "$MODE" = "stop" ]; then
  title "다시 켤 때"
  [ -d /opt/dongui ] && info "실습 서버는 다시 켜지면 DB와 가짜 AWS, 예측 서버까지 저절로 켜집니다. 서비스 화면만 npm run dev 로 켭니다. 지금 바로 켜려면 아래처럼 합니다."
  info "Docker Desktop을 켜고(실습 서버는 이미 켜져 있음) labs 폴더에서:  (cd day4 && docker compose up -d --wait)    3일차 것은 (cd day3 && docker compose up -d)"
  info "DB에 넣은 데이터는 그대로 있습니다. 가짜 AWS(Floci)에 올린 것만 사라져서, 예측을 다시 쓰려면 bash day4/lambda/deploy_floci.sh 를 다시 실행합니다."
fi
echo ""
