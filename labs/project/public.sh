#!/usr/bin/env bash
# 배포한 화면(7863번)을 로그인 없이 누구나 보게 열거나 닫는다. 실습 서버에서만 된다. labs 폴더에서 친다.
#   bash project/public.sh        지금 열려 있는지 보기
#   bash project/public.sh on     열기
#   bash project/public.sh off    닫기
# 배포 번호를 바꿨으면 뒤에 적는다: bash project/public.sh on 7861
set -euo pipefail
TOOL=/opt/dongui/public.sh PORT=${2:-7863}
[ -x "$TOOL" ] || { echo "이 명령은 내 실습 서버에서만 됩니다."; exit 1; }
case ${1:-status} in
  status) exec sudo "$TOOL" status ;;
  off) exec sudo "$TOOL" off "$PORT" ;;
  on)
    # AI 도구가 스스로 열지 못하게, 사람이 터미널에서 답해야만 열린다
    [ -t 0 ] && [ -t 1 ] || { echo "공개 주소는 사람이 터미널에서 직접 엽니다: bash project/public.sh on"; exit 1; }
    echo "열면 주소를 아는 사람은 누구나 볼 수 있습니다. 먼저 확인합니다."
    echo "  - 화면에 실제 데이터의 원래 값이나 공장 사진이 보이지 않는다 (하루 단위로 묶은 값은 된다)"
    echo "  - 화면에 API 키, 이름, 전화번호가 보이지 않는다"
    echo "  - AI가 답하는 화면이면 내 Gemini 한도를 남이 쓸 수 있다"
    read -r -p "모두 확인했으면 '공개' 라고 적습니다: " a
    [ "$a" = 공개 ] || { echo "열지 않았습니다."; exit 1; }
    exec sudo "$TOOL" on "$PORT" ;;
  *) sed -n '2,6p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
