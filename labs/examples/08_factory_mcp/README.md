# 예제: 공장 데이터 MCP 서버와 Kiro Power

주제 10선 #4, #9 · [목록](../README.md)

## 무엇을 하나

우리 공장 데이터를 Kiro에 꽂습니다.  
등록하고 나면 Kiro 채팅에 묻기만 해도 Kiro가 우리가 만든 도구를 스스로 골라 씁니다.

| | 무엇 | 주제 |
|---|---|---|
| **MCP 서버** (`server.py`) | 도구 11개를 내놓는 프로그램.<br>사용량, 요금, 이상, 추세, 밤으로 옮길 때 아끼는 돈, 생산 일정, 문서 찾기 | #4 |
| **Kiro Power** (`power/`) | MCP 연결 + 일하는 요령(점검 보고서 쓰는 순서와 양식)을 묶은 설치형 플러그인 | #9 |

1일차에 `aws-knowledge`라는 남이 만든 MCP 서버를 연결했습니다.  
이번에는 **우리가 만든 것을** 연결합니다.

도구는 노트북 3-4에서 에이전트에게 준 함수 그대로입니다.

> **Windows**의 명령은 WSL2(Ubuntu) 터미널에서 칩니다.  
> 서버가 Ubuntu(WSL2) 안의 파이썬으로 돌기 때문입니다.

## 먼저 확인: 서버가 켜지나

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
uv run python examples/08_factory_mcp/check_server.py
```

`[OK]`가 두 줄 나오면 됩니다.  
`No module named 'mcp'`가 나오면 `uv sync`를 한 번 하고 다시 합니다.

`server.py`를 직접 실행하면 아무 말 없이 멈춰 있습니다.  
Kiro가 말을 걸기를 기다리는 정상 상태이니 `Ctrl + C`로 끕니다.

## 방법 1: MCP 서버로 등록 (주제 4)

```bash
kiro-cli mcp add --name factory-energy --command bash --args '["-lc","cd ~/dongui-2026-winter-ai-camp-student/labs && exec uv run python examples/08_factory_mcp/server.py"]' --scope global
kiro-cli
```

채팅이 열리면 이렇게 물어봅니다.  
도구를 써도 되는지 물으면 허용합니다.

```
2025년 1월에 분쇄기(1)이 최대부하 시간대에 쓰는 전기를 절반만 밤으로 옮기면 얼마를 아껴?
```

`shift_saving` 도구를 부르고 **약 54,778원(671kWh)** 이라고 답하면 성공입니다.

**팀 폴더에서 할 때**는 이 명령으로 등록합니다(`bash project/start.sh`에서 8번을 고른 팀).

```bash
kiro-cli mcp add --name factory-energy --command bash --args '["-lc","cd ~/dongui-2026-winter-ai-camp-student/labs/project/team && exec uv run python app/server.py"]' --scope global --force
```

위의 명령을 그대로 두면 수업 폴더의 서버가 켜져, 우리가 더한 도구가 보이지 않습니다.

`server.py`를 고친 뒤에는 Kiro CLI를 끄고 다시 켭니다.

끊을 때: `kiro-cli mcp remove --name factory-energy --scope global`

## 방법 2: Kiro Power로 설치 (주제 9)

방법 1을 했다면 먼저 끊습니다(같은 도구가 두 번 보입니다).

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
kiro-cli powers install "$PWD/examples/08_factory_mcp/power"
kiro-cli --v3
```

```
2025년 3월 14일 공장 에너지 점검 보고서 써 줘
```

Kiro가 `factory-energy` Power를 켜고, 도구 다섯 개를 차례로 부릅니다.  
그 뒤 `power/skills/factory-energy-report/SKILL.md`의 양식대로 보고서를 씁니다.

방법 1과 달리 **순서와 양식을 말하지 않아도** 됩니다.

**Kiro IDE에서도 됩니다.**  
macOS와 Windows에서 모두 확인했습니다.

1. 왼쪽 세로줄의 **Kiro Settings** 아이콘 → 맨 아래 **Powers** → **Add Custom Power** → **Import power from a folder**
2. `labs/examples/08_factory_mcp/power` 폴더를 고릅니다.  
   Windows는 폴더 칸에 `\\wsl.localhost\Ubuntu-24.04\home\내이름\dongui-2026-winter-ai-camp-student\labs\examples\08_factory_mcp\power`를 넣습니다.  
   `Power "power" installed successfully`가 나오고, **MCP Servers**에 `power-data`가 `Connected (11 tools)`로 보이면 됩니다
3. 채팅에 위의 보고서 문장을 넣습니다.
   - 도구를 쓸 때마다 물으니 **Allow**를 열 번쯤 누릅니다.
   - 30초쯤 걸립니다

IDE에서 지울 때: **Powers**의 `factory-energy`를 누르고 **Uninstall**을 누릅니다.

CLI에서 지울 때: `kiro-cli powers uninstall factory-energy`.  
스킬 문서를 고쳤으면 지우고 다시 설치해야 반영됩니다.

## 코드 보는 법

- `server.py`의 `mcp.tool()`: 파이썬 함수 하나가 도구 하나가 됩니다.  
  함수 이름, 입력 칸, 설명(`"""..."""`)이 AI에게 보이는 사용 설명서입니다
- `power/plugin.json`: 이름과 `keywords`.  
  대화에 이 낱말이 나오면 Kiro가 이 Power를 켭니다
- `power/mcp.json`: 어떤 서버를 켤지.  
  팀 저장소에서는 이 안의 경로가 이미 팀 폴더로 바뀌어 있습니다
- `power/skills/.../SKILL.md`: 일하는 요령.  
  코드가 아니라 글입니다

형식 설명: [Kiro 공식 문서 (영어)](https://kiro.dev/docs/powers/create/)

## 이렇게 키워 보세요

- 도구 더하기: 예제 03의 이상탐지, 예제 05의 원가 계산
- 도구 설명을 일부러 모호하게 바꿔, Kiro가 잘못 고르는지 보기
- 스킬 더하기: 주간 회의 자료, 신입 사원에게 설비 설명하기
- 스킬이 있을 때와 없을 때의 보고서 비교

## 데이터

수업용 데이터로 돕니다.  
**도구는 집계한 값만 돌려주게 만듭니다.**  
Kiro도 클라우드 LLM이라 도구가 돌려준 값이 밖으로 나갑니다.

원본 표를 통째로 돌려주는 도구는 만들지 않습니다.
