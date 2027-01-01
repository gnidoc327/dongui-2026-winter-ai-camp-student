#!/usr/bin/env bash
# 팀 저장소를 만들거나(팀에서 한 명) 받는다(나머지 모두). labs 폴더의 터미널에서 친다:  bash project/start.sh
#
# 물어보지 않고 하기
#   bash project/start.sh new 저장소이름 --from 3 --invite 아이디1,아이디2
#   bash project/start.sh join 만든사람아이디/저장소이름
#   --from: 1~8 예제, t 강사의 디지털트윈, p 공장 사진, 0 빈 화면
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); LABS=$(dirname "$HERE"); TEAM=$HERE/team; TEACHER=gnidoc327
AGAIN="고친 뒤 다시 칩니다. 멈춘 데서 이어서 합니다: bash project/start.sh"
export PATH="$HOME/.local/bin:$PATH"

say() { printf '%s\n' "$*"; }
step() { printf '\n[%s] %s\n' "$1" "$2"; }
die() { printf '\n멈췄습니다: %s\n' "$1" >&2; shift; for x in "$@"; do printf '  %s\n' "$x" >&2; done; exit 1; }
ask() { local a; read -r -p "$1 " a || true; printf '%s' "$a"; }

ready() {   # 도구, GitHub 로그인, 커밋에 적힐 이름
  for c in git gh uv python3; do command -v $c > /dev/null || die "$c 가 없습니다." "내 실습 서버에서 하면 다 들어 있습니다. 내 노트북이라면 guides/setup-guide.md 와 day4/README.md 의 준비를 먼저 합니다."; done
  gh auth setup-git -h github.com --force      # git도 gh의 로그인을 쓴다. 먼저 해 두면 로그인할 때 영어 질문이 하나 준다
  if ! gh auth status -h github.com > /dev/null 2>&1; then
    say "GitHub 로그인이 필요합니다. 15분 안에 합니다."
    say "  1. 아래에 나오는 여덟 글자 코드를 복사하고 Enter를 칩니다."
    say "  2. 브라우저에서 https://github.com/login/device 를 열고 코드를 붙여 넣습니다."
    say "  3. 화면을 맨 아래로 내려 초록색 Authorize github 단추를 누릅니다. 단추는 보이고 나서 잠깐 뒤에 켜집니다."
    say ""
    local quiet=; [ -x /opt/dongui/public.sh ] && quiet=--clipboard=false      # 실습 서버에는 복사해 둘 곳이 없다. 두면 영어 경고가 나온다
    gh auth login -h github.com -p https -w $quiet || die "GitHub 로그인이 끝나지 않았습니다. 15분이 지났으면 새 코드를 받습니다." "다시: bash project/start.sh"
  fi
  ME=$(gh api user --jq .login) || die "GitHub 계정을 읽지 못했습니다." "gh auth login 을 다시 합니다."
  if [ -z "$(git config --global user.email || true)" ]; then
    git config --global user.name "$ME"
    git config --global user.email "$(gh api user --jq .id)+$ME@users.noreply.github.com"
    say "커밋에 적힐 이름을 $ME 로 정했습니다."
  fi
  say "GitHub 아이디: $ME"
}

settle() {   # 받은 뒤 모두가 하는 준비
  cd "$TEAM"
  git config core.hooksPath .githooks          # 키와 데이터가 섞인 커밋을 막는다
  git config pull.rebase false                 # git pull 만 쳐도 합치기로
  git config branch.main.mergeOptions --no-edit     # 합칠 때 편집기가 열리지 않게
  if [ ! -f .env ]; then
    if [ -f "$LABS/.env" ]; then cp "$LABS/.env" .env; say "내 API 키(labs/.env)를 project/team/.env 로 옮겼습니다."; else cp .env.example .env; say "project/team/.env 에 GEMINI_API_KEY 를 넣습니다."; fi
    chmod 600 .env
  fi
  say "패키지를 준비합니다. 처음에는 1분쯤 걸립니다."
  uv sync -q
  uv run check.py || say "(실패가 나와도 저장소는 준비됐습니다. 위의 '할 일'대로 고칩니다)"
}

base() {   # 고른 출발점을 app/ 에 넣는다
  local from=$1 dir
  rm -f app/.gitkeep
  case $from in
    [1-7]) dir=$(ls -d "$LABS/examples/0${from}_"*); cp "$dir"/*.py "$LABS/examples/_shared.py" app/ ;;
    8) # 화면은 에이전트 팀(07), 그 도구를 Kiro에 꽂는 서버(08)를 함께
      cp "$LABS"/examples/07_agent_team/*.py "$LABS/examples/_shared.py" "$LABS"/examples/08_factory_mcp/*.py app/
      cp -R "$LABS/examples/08_factory_mcp/power" power
      perl -0pi -e 's/LABS = Path\(__file__\)\.resolve\(\)\.parents\[2\]\nsys\.path\.insert\(0, str\(LABS\)\)\nsys\.path\.insert\(0, str\(LABS \/ "examples" \/ "07_agent_team"\)\)/sys.path.insert(0, str(Path(__file__).resolve().parents[1]))   # common 폴더를 찾게/' app/server.py
      perl -pi -e 's#/labs && exec uv run python examples/08_factory_mcp/server\.py#/labs/project/team && exec uv run python app/server.py#' power/mcp.json ;;
    t) # 강사의 디지털트윈을 통째로. 값, 탐지, 화면, LLM 리포트가 이미 파일로 나뉘어 있다
      cp "$HERE"/digital-twin/*.py "$HERE"/digital-twin/{map.md,playbook.md,profile.json} app/; cp -R "$HERE/digital-twin/static" app/static
      rm -f app/static/making.*; perl -ni -e 'print unless /making\.html/' app/static/index.html      # 만든 기록은 강사의 것이라 뺀다. 우리 기록은 CHANGELOG.md
      cp "$HERE/starters/twin/run.sh" run.sh
      perl -pi -e 's#^(\s+)uv run python project/digital-twin/(app|report)\.py.*#$1bash run.sh#; s#project/digital-twin/#app/#g' app/*.py
      perl -pi -e 's#data/fake#fake#g' app/{app,control,learn,report,works}.py
      RULES=$(cat "$HERE/starters/twin/rules.md") perl -pi -e 's/^- 화면은 `app\/app\.py`, 계산은.*/$ENV{RULES}/' AGENTS.md
      perl -pi -e 's#mkdir /app && chown app /app#mkdir -p /app/fake && chown -R app /app#' Dockerfile
      perl -pi -e '$_ .= "      - fake:/app/fake                 # 쌓인 값과 배운 기준. 다시 배포해도 남는다\n" if m#:/app/data:ro#; $_ .= "volumes:\n  fake:\n" if eof' compose.yaml ;;
    p) cp "$HERE"/starters/photo/*.py app/ ;;
    0) cp "$HERE/starters/blank/app.py" app/; cp "$HERE/starters/blank/run.sh" run.sh ;;
  esac
  perl -pi -e 's#^실행:.*#실행:  bash run.sh#; s#labs/\.env#.env#g' app/*.py
}

goodname() { [[ $1 =~ ^[a-z0-9][a-z0-9-]{1,38}$ ]] || die "저장소 이름은 영어 소문자, 숫자, - 로 두 글자 이상 적습니다. 예: team-a-energy"; }

frame() {   # 저장소이름 출발점: 팀 폴더를 만들고 첫 커밋까지
  local name=$1 from=$2
  step 1/4 "팀 폴더 만들기: labs/project/team"
  mkdir -p "$TEAM"; cp -R "$HERE/template/." "$TEAM/"; cd "$TEAM"
  cp -R "$LABS/common" common
  find . -name __pycache__ -type d -prune -exec rm -r {} +
  perl -pi -e 's#labs/\.env#.env#g' common/*.py
  mkdir -p .kiro; ln -sfn ../.claude/skills .kiro/skills     # Kiro와 Claude Code가 같은 스킬을 쓰게
  chmod +x run.sh .githooks/pre-commit
  base "$from"
  NAME=$name perl -pi -e 's/\(팀 이름\)/$ENV{NAME}/g' README.md docs/slides.md
  git init -q -b main; git config core.hooksPath .githooks
  git add -A; git commit -qm "시작: 팀 저장소 틀"
}

new() {   # 저장소이름 출발점 초대할아이디(쉼표나 빈칸)
  local name=$1 from=$2 friends=${3//,/ } u old
  goodname "$name"
  case $from in T | ㅅ) from=t ;; P | ㅔ) from=p ;; esac          # 큰 글자나 한글 자판으로 쳐도 알아듣는다
  case $from in [1-8tp0]) ;; *) die "'$from' 은 고를 수 없습니다." "1~8, t, p, 0 가운데 하나를 적습니다. 다시: bash project/start.sh" ;; esac
  old=$(git -C "$TEAM" config remote.origin.url 2> /dev/null || true)      # 저장소는 생겼는데 올리다 멈췄으면 그 주소가 남아 있다
  [[ $old != *[:/]$ME/$name.git ]] && gh repo view "$ME/$name" > /dev/null 2>&1 && die "GitHub에 $ME/$name 이 이미 있습니다." "다른 이름을 쓰거나, 그 저장소를 받습니다: bash project/start.sh join $ME/$name"
  if [ -e "$TEAM/.git" ]; then step 1/4 "팀 폴더는 지난번에 만든 것을 씁니다: labs/project/team"; cd "$TEAM"; else frame "$name" "$from"; fi
  step 2/4 "GitHub에 비공개 저장소 만들기: $ME/$name"
  if [[ $old != *[:/]$ME/$name.git ]]; then
    [ -z "$old" ] || git remote remove origin
    gh repo create "$name" --private --source=. --remote=origin > /dev/null || die "저장소를 만들지 못했습니다. 위의 글을 봅니다." "$AGAIN"
  fi
  git push -qu origin main || die "저장소는 만들었는데 올리지 못했습니다. 위의 글을 봅니다." "$AGAIN"
  step 3/4 "초대하기 (강사 $TEACHER 포함)"
  for u in $friends $TEACHER; do
    [ "$u" = "$ME" ] && continue
    if gh api -X PUT "repos/$ME/$name/collaborators/$u" --silent 2> /dev/null; then say "  초대함: $u"; else say "  못 함: $u (아이디를 다시 봅니다. 나중에: gh api -X PUT repos/$ME/$name/collaborators/아이디)"; fi
  done
  step 4/4 "내 컴퓨터 준비하기"
  settle
  say ""; say "다 됐습니다. https://github.com/$ME/$name"
  say "팀원에게 이 한 줄을 보냅니다. 각자 자기 서버의 labs 폴더에서 칩니다:"
  say ""; say "    bash project/start.sh join $ME/$name"; bye
}

join() {   # 만든사람아이디/저장소이름
  local repo=${1#https://github.com/} id; repo=${repo%.git}; repo=${repo%/}
  [[ $repo =~ ^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$ ]] || die "만든사람아이디/저장소이름 모양으로 적습니다. 예: jiwoo/team-a-energy"
  [ -e "$TEAM" ] && die "만들다 만 팀 폴더가 있습니다: labs/project/team" "이름을 바꿔 두고 다시 합니다: mv project/team project/team-old"
  step 1/2 "초대 받아들이고 저장소 받기: $repo"
  id=$(gh api user/repository_invitations --jq ".[] | select((.repository.full_name | ascii_downcase) == (\"$repo\" | ascii_downcase)) | .id" | head -1)
  [ -n "$id" ] && gh api -X PATCH "user/repository_invitations/$id" --silent && say "  초대를 받아들였습니다."
  gh repo clone "$repo" "$TEAM" -- -q || die "저장소를 받지 못했습니다." "이름이 맞는지 봅니다: $repo" "초대를 안 받았으면, 만든 사람에게 내 GitHub 아이디($ME)를 알려 줍니다."
  step 2/2 "내 컴퓨터 준비하기"
  settle
  say ""; say "다 됐습니다."; bye
}

bye() {
  say ""; say "이제 이렇게 합니다."
  say "    cd project/team"
  say "    bash run.sh          앱 켜기. 포트(PORTS) 탭에서 7860 줄의 주소를 누릅니다"
  say "    kiro-cli             AI 켜기(Claude Code는 claude). /team 까지 치면 할 수 있는 일이 나옵니다"
}

if [ -e "$TEAM/.git" ] && git -C "$TEAM" rev-parse -q --verify origin/main > /dev/null; then      # 한 번이라도 GitHub에 올라간 것
  say "팀 폴더가 이미 있습니다: labs/project/team  ($(git -C "$TEAM" config remote.origin.url))"
  say "팀원 것을 받으려면 cd project/team 뒤에 git pull, 다른 저장소로 바꾸려면 폴더의 이름을 먼저 바꿉니다: mv project/team project/team-old"; exit 0
fi
[ -e "$TEAM/.git" ] && say "지난번에 GitHub에 올리다 멈췄습니다. 만든 폴더는 그대로 두고 이어서 합니다."
[ -e "$TEAM" ] && [ ! -e "$TEAM/.git" ] && die "labs/project/team 이 있는데 저장소가 아닙니다. 하다가 멈춘 것입니다." "이름을 바꿔 두고 다시 합니다: mv project/team project/team-old"
[ -d "$HERE/template" ] || die "template 폴더가 없습니다." "git pull 로 자료를 새로 받습니다."

case ${1:-} in
  new)
    shift; name=${1:-}; [ $# -gt 0 ] && shift; from=0; friends=
    while [ $# -gt 0 ]; do case $1 in --from) from=${2:-}; shift 2 ;; --invite) friends=${2:-}; shift 2 ;; *) die "모르는 말입니다: $1" ;; esac; done
    ready; new "$name" "$from" "$friends" ;;
  join) ready; join "${2:-}" ;;
  "")
    ready
    say ""; say "무엇을 할까요?"
    say "  1) 팀 저장소를 새로 만든다 (팀에서 한 명만)"
    say "  2) 이미 만든 팀 저장소를 받는다 (나머지 모두)"
    case $(ask "번호:") in
      1)
        name=$(ask "저장소 이름 (영어 소문자, 숫자, -. 예: team-a-energy):"); goodname "$name"
        from=
        if [ ! -e "$TEAM/.git" ]; then
          say ""; say "무엇에서 시작할까요? 다른 예제의 것은 나중에 AI에게 시켜 더할 수 있습니다."
          say "  1) 전력 대시보드         2) 다음 달 요금 예측     3) 설비 이상 알리미"
          say "  4) 탄소 리포트           5) 제품별 전기 원가      6) AI 어시스턴트(채팅)"
          say "  7) 에이전트 팀           8) 공장 데이터 MCP 서버"
          say "  t) 3D 공장 디지털트윈(강사의 본보기)"
          say "  p) 공장 사진 불량 판정(두부, 다이캐스팅)          0) 빈 화면"
          from=$(ask "번호 (모르겠으면 1):")
        fi
        friends=$(ask "초대할 팀원의 GitHub 아이디 (빈칸으로 띄워 적기. 나중에 해도 됩니다):")
        new "$name" "${from:-1}" "$friends" ;;
      2) join "$(ask "만든 사람이 보내 준 이름 (만든사람아이디/저장소이름):")" ;;
      *) die "1 이나 2 를 적습니다." ;;
    esac ;;
  *) sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//' ;;
esac
