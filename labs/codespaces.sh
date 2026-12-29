#!/usr/bin/env bash
# GitHub Codespaces 준비를 한 번에 합니다. Codespace를 만들면 저절로 돕니다(.devcontainer/devcontainer.json).
# 안 돌았거나 중간에 끊겼으면 터미널에서 다시 칩니다. 여러 번 해도 됩니다.
#
#   bash /workspaces/dongui-2026-winter-ai-camp-student/labs/codespaces.sh
#
# 하는 일: 실습 폴더 잇기 → uv, Python, 패키지, 데이터(setup.sh) → Kiro CLI 설치
if [ -z "${BASH_VERSION:-}" ]; then exec bash "$0" "$@"; fi
set -u
trap '' INT   # 편집기가 터미널에 Ctrl+C를 넣어도 끊기지 않게 (2026-12-29에 4/7에서 끊긴 적이 있다)
cd "$(dirname "$0")" || exit 1
ROOT="$(cd .. && pwd -P)"
NAME=dongui-2026-winter-ai-camp-student
case "${ROOT}" in
  /workspaces/*) ;;
  *) echo "Codespaces에서만 쓰는 스크립트입니다. WSL2와 macOS는 bash setup.sh 를 칩니다."; exit 1 ;;
esac

echo "[1/3] 실습 폴더 잇기 (~/${NAME})"
[ "$(readlink -f "${HOME}/${NAME}" 2>/dev/null)" = "${ROOT}" ] || ln -sfn "${ROOT}" "${HOME}/${NAME}"
# 4일차에 내 저장소로 올릴 수 있게, 수업 저장소 전용 토큰을 터미널에서 뺀다
grep -qx 'unset GITHUB_TOKEN' "${HOME}/.bashrc" 2>/dev/null || echo 'unset GITHUB_TOKEN' >> "${HOME}/.bashrc"

# 입력칸을 아랫줄로: 폴더 이름이 길어 명령을 칠 자리가 좁다
grep -q 'dongui-prompt' "${HOME}/.bashrc" 2>/dev/null || cat >> "${HOME}/.bashrc" <<'RC'
[ -n "${PS1:-}" ] && PS1="${PS1%\$ }"$'\n''$ '   # dongui-prompt: 입력칸을 아랫줄로
RC

echo "[2/3] uv, Python, 실습 패키지, 데이터 (3~5분)"
cd "${HOME}/${NAME}/labs" || exit 1
NO_LAUNCH=1 SKIP_MODELS=1 bash setup.sh || { echo; echo "❌ 멈췄습니다. 이 명령을 다시 치세요: bash ${ROOT}/labs/codespaces.sh"; exit 1; }

echo
echo "[3/3] Kiro CLI"
export PATH="${HOME}/.local/bin:${PATH}"
if command -v kiro-cli >/dev/null 2>&1; then echo "   ✅ 있음"
elif curl -fsSL https://cli.kiro.dev/install | bash; then echo "   ✅ 설치함"
else echo "   ⏳ 설치하지 못했습니다. 위 명령을 다시 치세요"; fi

echo
echo "✅ Codespaces 준비 끝. 새 터미널을 열고(≡ → 터미널 → 새 터미널) 이어서 두 가지를 합니다."
echo "   1. Gemini 키: 왼쪽 파일 목록의 labs/.env 에 넣기"
echo "   2. Kiro 로그인: bash labs/kiro-login.sh"
