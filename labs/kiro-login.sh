#!/usr/bin/env bash
# Kiro CLI에 과정 계정으로 로그인합니다. 나온 주소를 브라우저에서 열고, 코드가 같은지 본 뒤 "액세스 허용"을 누릅니다.
#   bash ~/dongui-2026-winter-ai-camp-student/labs/kiro-login.sh
export PATH="${HOME}/.local/bin:${PATH}"
command -v kiro-cli >/dev/null 2>&1 || curl -fsSL https://cli.kiro.dev/install | bash || exit 1
if kiro-cli whoami 2>/dev/null | grep -qi "identity center"; then echo "✅ 이미 로그인되어 있습니다"
else
  kiro-cli login --use-device-flow --license pro --region us-east-1 \
    --identity-provider "https://ssoins-7223119e98b6d24a.us-east-1.portal.amazonaws.com" || exit 1
fi
# 4일차에 쓸 AWS 문서 찾기(MCP). 이미 있으면 그대로 둔다
kiro-cli mcp list 2>&1 | grep -q aws-knowledge ||
  kiro-cli mcp add --name aws-knowledge --url https://knowledge-mcp.global.api.aws --scope global
kiro-cli whoami
echo "✅ 끝. labs 폴더에서 kiro-cli --v3 로 켭니다"
