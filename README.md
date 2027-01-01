# 동의대학교 2026 동계 AI 교육 — 실습 자료

공장 전력 데이터로 머신러닝, LLM, RAG, 멀티에이전트를 실습하고 서비스로 배포까지 해 보는 5일 과정의 실습·강의 자료입니다.

## 5일 뒤 여러분이 만들 것

[![완성된 서비스 화면. 왼쪽은 공장 전력 그래프, 오른쪽은 AI 챗봇](slides/img/preview-site.jpg)](https://my-energy-service.vercel.app)

- **[완성된 예 열어 보기](https://my-energy-service.vercel.app)**: 4일차에 한 사람이 하나씩, 자기 주소로 올립니다. 챗봇은 자기 API 키를 넣어야 답합니다.
- **[팀 프로젝트 주제 10개 미리 보기](https://gnidoc327.github.io/dongui-2026-winter-ai-camp-student/slides/preview.html)**: 5일차에 하나를 골라 발표회(1/15)까지 만듭니다.

## 시작하기

**3일차부터는 내 실습 서버로 합니다.** 내 컴퓨터에 설치할 것도, AWS 계정도 필요 없습니다.

1. 과정 슬랙 채널의 **실습 서버 주소** 탭에서 **내 번호의 주소**를 누릅니다.
2. 같은 줄의 **비밀번호**를 넣고 **들어가기**를 누릅니다.
3. 왼쪽 목록에서 `.env`를 열어 Gemini 키를 넣습니다(처음 한 번).

처음부터 `labs` 폴더가 열려 있습니다. 새 터미널도 `labs`에서 시작하니 `cd`를 하지 않아도 됩니다.

자세한 것은 [내 실습 서버로 실습하기](guides/stuck-guide.md#내-실습-서버로-실습하기)에 있습니다.

### Codespaces로 하기 (1일차, 2일차)

1. GitHub에 로그인하고, 이 화면 위쪽의 **Code → Codespaces → Create codespace on main**을 누릅니다.
2. 저절로 설치되고 **✅ Codespaces 준비 끝**이 나옵니다(5분쯤). 다음 날부터는 https://github.com/codespaces 에서 쓰던 것을 엽니다.
3. 안 나왔으면 터미널에 `cd /workspaces/dongui-2026-winter-ai-camp-student && bash labs/codespaces.sh`를 칩니다.

자세한 것은 [브라우저에서 실습하기](guides/stuck-guide.md#브라우저에서-실습하기-github-codespaces)에 있습니다.

### 내 노트북에 설치하기 (원하는 사람만)

1. [개발환경 세팅 가이드](guides/setup-guide.md)를 처음부터 따라 합니다 (Windows는 WSL2, macOS는 터미널).
2. 이 저장소를 받습니다.

```bash
cd ~
git clone https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student.git
cd dongui-2026-winter-ai-camp-student/labs
bash setup.sh      # Python·pip 확인 → 패키지 → 데이터 → Ollama 모델 → 점검 → JupyterLab
```

- Windows는 **WSL2(Ubuntu) 터미널**, macOS는 **터미널**에서 실행합니다.
- 처음엔 5~30분, 다음부터는 몇 초입니다.
- 멈췄을 때 하는 법은 [세팅 가이드](guides/setup-guide.md)에 있습니다.
- **3일차부터 WSL2로 하는 사람**은 [이 순서](guides/setup-guide.md#3일차부터-wsl2로-실습하기)로 켭니다. 첫 코드 셀에서 고르면 내 그래픽카드가 답합니다.

**막히면** [막혔을 때](guides/stuck-guide.md)를 보거나, Kiro 채팅에 오류 문구를 그대로 붙여 넣습니다.

## 팀 프로젝트 (1/5부터)

**[팀 프로젝트, 여기부터](labs/project/README.md)** 를 열고 위에서부터 차례로 합니다.

```bash
bash project/start.sh      # labs 폴더에서. 팀 저장소를 만들거나 받습니다
```

- **[강사의 본보기: 3D 공장 디지털트윈](labs/project/digital-twin/README.md)**: 강사가 AI에게 말로 시켜 만든 것. 코드와, 어떤 말로 시켰는지의 기록
- [AI 도구 쓰는 법: Kiro CLI, Claude Code, AGENTS.md와 CLAUDE.md](labs/project/ai-tools.md)
- [배포와 서버: 도커, 공개 주소, AWS 요청](labs/project/deploy.md)
- [주제 10선](guides/project-topics.md), [일정과 내야 할 것](guides/project-guide.md)

**수업이 끝나면** `bash cleanup.sh`로 켜 둔 것을 끕니다. 자세한 것은 [정리 가이드](guides/cleanup-guide.md)에 있습니다.

**자료가 바뀌면** `git pull`로 받습니다. `Your local changes ... would be overwritten`으로 멈추면 이렇게 합니다.

1. `git stash`를 칩니다. 내가 고친 것을 따로 치워 두는 명령이라 지워지지 않습니다.
2. 다시 `git pull` 합니다.
3. 꺼내는 법은 [labs/README.md](labs/README.md#안-될-때)에 있습니다.

## 구성

| 폴더 | 내용 |
|---|---|
| [`labs/`](labs/) | 실습 노트북(일자별), 예제 프로젝트, 4일차 서비스 템플릿, [팀 프로젝트 시작하기](labs/project/README.md), 점검 스크립트 |
| [`guides/`](guides/) | **[용어집(처음 듣는 말 한 줄 풀이)](guides/glossary.md)**, 세팅·터미널·Kiro 가이드, [정리 가이드(끄기와 지우기)](guides/cleanup-guide.md), 프로젝트 안내·주제 10선, 선택 과제([이미지](guides/optional-vision.md), [증류 심화](guides/distill-advanced.md)) |
| [`slides/`](slides/) | 일자별 강의 슬라이드. [브라우저에서 바로 보기](https://gnidoc327.github.io/dongui-2026-winter-ai-camp-student/slides/) (← → 이동, F 전체화면) |

## 일정

| 날짜 | 주제 |
|---|---|
| 12/28 (월) | 개발환경 구축, AI·머신러닝 기초 |
| 12/29 (화) | 시계열 분석과 LLM |
| 12/30 (수) | 딥러닝, RAG, 멀티에이전트, 증류 |
| 1/4 (월) | 서비스 만들고 배포하기 |
| 1/5 (화) | 제조 데이터 연계, 예제 프로젝트, 프로젝트 OT |
| 1/6 ~ 1/14 | 팀 프로젝트 (온라인) |
| 1/15 (금) | 발표회 |

## 데이터 안내

- 수업용 전력 데이터는 직접 생성한 가상 데이터입니다(`labs/tools/generate_power.py`).
- 과정에서 제공받는 실제 수집 데이터는 이 저장소에 없으며, **외부에 올리지 않습니다.**
- `labs/data/docs/`의 문서는 수업용 가상 문서입니다.
