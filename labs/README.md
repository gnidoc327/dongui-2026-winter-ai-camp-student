# labs — 실습 자료

공장 전력 데이터로 머신러닝, LLM, RAG, 멀티에이전트를 실습하고 서비스로 배포까지 해 봅니다.

- 노트북은 위에서부터 **그대로 실행하면 끝까지 돕니다.**
- 빈칸 채우기는 없습니다.  
  바꿔 볼 곳은 "🔧 바꿔 보기"로 안내합니다.

## 빠른 시작: 내 실습 서버 (3일차부터)

1. 과정 슬랙 채널의 **실습 서버 주소** 탭에서 **내 번호의 주소**를 누릅니다.
2. 같은 줄의 **비밀번호**를 넣고 **들어가기**를 누릅니다.
3. 왼쪽 목록에서 `.env`를 열어 Gemini 키를 넣습니다(처음 한 번).

처음부터 `labs` 폴더가 열려 있습니다. 새 터미널도 `labs`에서 시작하니 `cd`를 하지 않아도 됩니다.

설치할 것은 없습니다.  
자세한 것은 [내 실습 서버로 실습하기](../guides/stuck-guide.md#내-실습-서버로-실습하기)에 있습니다.

## 팀 프로젝트 (1/5부터)

**[팀 프로젝트, 여기부터](project/README.md)** 를 열고 위에서부터 차례로 합니다.

| 무엇 | 어디 |
|---|---|
| 강사의 본보기: 3D 공장 디지털트윈 | [project/digital-twin](project/digital-twin/README.md) |
| 팀 저장소 만들기, 받기 | labs 폴더에서 `bash project/start.sh` |
| Kiro와 Claude Code 쓰는 법, `AGENTS.md`와 `CLAUDE.md` | [project/ai-tools.md](project/ai-tools.md) |
| 배포, 도커, AWS 요청 | [project/deploy.md](project/deploy.md) |

## Codespaces로 하기 (1일차, 2일차)

1. [실습 저장소](https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student)에서 **Code → Codespaces → Create codespace on main**을 누릅니다.
2. 저절로 설치되고 **✅ Codespaces 준비 끝**이 나옵니다(5분쯤).
3. 안 나왔으면 터미널에 칩니다: `cd /workspaces/dongui-2026-winter-ai-camp-student && bash labs/codespaces.sh`

자세한 것은 [브라우저에서 실습하기](../guides/stuck-guide.md#브라우저에서-실습하기-github-codespaces)에 있습니다.

## 내 노트북에 설치하기 (원하는 사람만)

1. 처음이라면 [세팅 가이드](../guides/setup-guide.md) 1단계를 먼저 끝냅니다.
   - Windows는 WSL2 설치, 공통은 [터미널 설정](../guides/terminal-guide.md)입니다.
   - 순서를 바꾸면 나중에 터미널 설정이 `uv` 경로를 지웁니다.
2. Windows는 **WSL2(Ubuntu) 터미널**, macOS는 **터미널**을 엽니다.
3. 회색 상자를 통째로 복사해 붙여 넣고 Enter.

```bash
cd ~
git clone https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student.git
cd dongui-2026-winter-ai-camp-student/labs
bash setup.sh
```

`setup.sh`가 하는 일은 이렇습니다.

- 컴퓨터·Python·pip를 확인합니다.
- 실습용 Python 3.12와 패키지(남이 만들어 둔 코드 묶음), 실습 데이터, Ollama 모델(내 노트북에서 도는 AI 모델)을 준비합니다.
- JupyterLab(실습 파일을 여는 화면)을 띄웁니다.

수업에서는 모델(약 4.5GB)을 `bash download.sh`로 먼저 받습니다.  
처음엔 5~10분, 다음부터는 몇 초입니다.

자세한 내용과 문제 해결은 [세팅 가이드 2단계](../guides/setup-guide.md#빠른-길-setupsh-한-번-권장).

![setup.sh가 끝난 화면. 1일차 첫 시간에는 Kiro·API 키 줄이 [실패]·[주의]로 나오는 게 정상](../guides/img/setup-02-end.jpg)

▲ **네모 1**: 요약 줄입니다.<br>1일차 첫 시간에는 `1단계 OK | 2단계 OK`면 됩니다.<br>**네모 2**: 마지막에 `✅ 실습 Python 환경 준비 끝` 줄이 나오면 성공입니다.

다음에 노트북을 다시 열 때:

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
uv run jupyter lab
```

**3일차부터 WSL2로 하는 사람은** Docker Desktop을 먼저 켜고 한 줄씩 칩니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student
git stash                            # 내가 고친 것을 따로 보관
git pull                             # 새 자료 받기
cd labs
bash download.sh                     # 모델과 Docker 이미지. 받아 둔 것은 건너뜁니다
(cd day3 && docker compose up -d)    # 3일차 DB 켜기. 괄호까지 함께 칩니다
uv run jupyter lab
```

첫 코드 셀에서 `ollama:gemma3:4b` 줄의 맨 앞 `# `을 지우면 내 그래픽카드가 답합니다.  
자세한 것은 [3일차부터 WSL2로 실습하기](../guides/setup-guide.md#3일차부터-wsl2로-실습하기)에 있습니다.

- 셀을 고르고 **Shift + Enter**로 실행합니다.  
  끝낼 때는 터미널에서 `Ctrl + C` 두 번.
- 처음 듣는 말이 나오면 [용어집](../guides/glossary.md)에서 찾습니다(`Ctrl/⌘ + F`).
- 수업이 끝나면 `bash cleanup.sh`로 Docker 컨테이너를 끕니다(지우는 것 없음).  
  무엇을 언제 끄고 지우는지는 [정리 가이드](../guides/cleanup-guide.md)에 있습니다.
- Kiro IDE로 열어도 됩니다(커널은 `.venv` 선택).  
  [세팅 가이드 '실습 노트북 여는 법'](../guides/setup-guide.md#실습-노트북-여는-법)
- Python 파일은 항상 **`uv run ...`** 으로 실행합니다.  
  `python3 파일.py`는 컴퓨터에 원래 있던 오래된 Python을 씁니다.

![JupyterLab에서 2-2 노트북을 실행한 화면. 위가 왼쪽의 파일 목록, 아래가 오른쪽의 셀과 실행 결과(그래프)](img/crop-notebook-run.jpg)

▲ **네모 1**: 왼쪽 파일 목록에서 노트북을 두 번 눌러 엽니다.<br>**네모 2**: 셀을 눌러 고르고 **Shift + Enter**를 치면 바로 아래에 결과(그래프)가 나옵니다.

## 수업 전에 할 일

| 언제까지 | 할 일 | 크기·시간 |
|---|---|---|
| 1일차(12/28) | 노트북, 충전기, 저장 공간 20GB 비우기.<br>설치는 모두 수업에서 함께 합니다([세팅 가이드](../guides/setup-guide.md)).<br>Kiro 등록 메일이 오면 1시간 안에 비밀번호만 정해 둡니다 | 5분 |
| 2일차(12/29) | `.env`에 Gemini API 키 넣기 (가이드 4-2)와 노트북 1-4로 확인하기 | 10분 |
| 3일차(12/30) | Docker Desktop 실행, `cd day3 && docker compose up -d`.<br>이미지와 `bge-m3`는 1일차에 `bash download.sh`로 받아 둔 것 | 1분 |
| 4일차(1/4) | 1일차 5교시에 [`day4/README.md`의 "4일차 준비"](day4/README.md#4일차-준비-1일차에-함께)를 함께 합니다(GitHub·Vercel 가입, `bash download.sh` 두 번째).<br>못 끝냈으면 3일차가 끝나기 전에 마칩니다 | 20분 |
| 5일차(1/5) | 팀에서 해 보고 싶은 주제 생각해 오기 ([주제 10선](../guides/project-topics.md)) | |

## 실제로 돌려 본 결과 (강사 맥 M1, 로컬 `gemma3:4b`)

노트북을 새로 받은 저장소에서 처음부터 실행해 모두 끝까지 돌았습니다(노트북당 3~40초).

내 결과가 아래와 크게 다르면 데이터를 다시 만들어 보세요(`uv run python tools/generate_power.py`).

| 노트북 | 이렇게 나오면 정상 |
|---|---|
| 1-6 | max_depth 제한 없는 Decision Tree: 학습 오차 0.00, 평가 오차 2.5kW 이상 (과적합) |
| 2-4 | 평균 오차(MAE): 평균값 41.85 / 지난주 같은 시각 6.18 / 트리 5.40kW |
| 2-5 | IsolationForest가 고장 정지·역률 저하를 잡고, 순간 과부하는 1시간 데이터로는 못 잡음 |
| 3-1 | 신경망 MAE 5.3 ~ 5.4(컴퓨터마다 조금 다름. 트리 5.40과 비슷), 둘을 평균 내면 5.1 ~ 5.2kW |
| 3-2 | 그래프 검색 맞힌 개수: A(로컬 LLM 설명문) 1/5, B(코드가 계산한 특징) 5/5 |
| 3-3 | RAG 없이는 없는 날짜를 지어내고, RAG로는 "86% → 68%, 진상 콘덴서 이상"과 근거 번호 |
| 3-6 | Teacher(큰 모델)와 같은 판단(첫 표): 학습 전 43% → 임베딩 Student(작은 모델) 85%(처음 보는 유형 67%).<br>나누는 방법을 바꿔 다섯 번 평균 내면 본 유형 78%, 처음 보는 유형 66%. 판단 시간은 0.3~0.7초 → 약 0.02초(컴퓨터마다 다름) |
| 5-2 | 3월 개당 전기원가: 브래킷 38.7 / 커버 50.2 / 하우징 63.2원 |

LLM 답 문장은 실행할 때마다, 그리고 모델(Gemini·Upstage·Ollama)마다 조금씩 다릅니다.  
숫자는 코드가 계산하므로 같아야 합니다.

## 노트북 순서

| 날짜 | 노트북 | 내용 |
|---|---|---|
| 1일차 | `00_check_notebook` | 노트북이 실습 환경(`.venv`)으로 도는지 확인 |
| | `day1/1_04_api_keys` | API 키가 되는지 확인, 로컬·Gemini·Upstage 견주기, 한도와 토큰 |
| | `day1/1_05_missions` | 먼저 끝난 사람: LLM에게 내 질문 하기, Kiro로 그래프, Gradio 화면 |
| | `day1/1_06_ml_basics` | 학습·평가 나누기, 과적합 |
| 2일차 | `day2/2_01_sensor_data` | 5초 → 1분 → 1시간 리샘플링, 결측치, **Kiro Steering** |
| | `day2/2_02_eda_cost` | 설비별·시간대별 사용량, 전기요금·탄소 |
| | `day2/2_03_llm_basics` | LLM에 역할 주기, temperature, 데이터·그래프 읽히기 |
| | `day2/2_04_forecast` | 사용량 예측(Baseline → 트리 모델), 예측으로 4월 요금 추정, **Kiro Hooks** |
| | `day2/2_05_anomaly` | 이상탐지(z-점수, IsolationForest), 정답표로 채점 |
| | `day2/2_06_llm_report` | JSON으로 답 받기, 도구 호출, 일일 리포트 |
| 3일차 | `day3/3_01_deep_learning` | 신경망으로 예측, 트리 모델과 비교 |
| | `day3/3_02_embedding` | 임베딩(bge-m3), 벡터 DB(PostgreSQL+pgvector), S3, **그래프 이미지 임베딩**(그림을 말로 찾기) |
| | `day3/3_03_rag` | RAG: 문서를 찾아 근거와 함께 답하기 |
| | `day3/3_04_multi_agent` | 에이전트 = LLM + 도구(예측·이상탐지·검색) + 반복, 전문가 세 명 |
| | `day3/3_05_multi_agent_team` | Orchestrator(지휘자)와 전문가 팀, 채팅 화면 |
| | `day3/3_06_distill` | 증류: 큰 모델의 판단을 작은 모델에게 |
| 4일차 | `day4/` | 서비스 템플릿을 먼저 배포하고 데이터(DB), 예측 모델, LLM을 차례로 연결.<br>예측 서버와 S3는 가짜 AWS(Floci: AWS와 같은 API를 내 노트북에서 받아 처리하는 오픈소스 에뮬레이터)에서 돌림.<br>Kiro Specs 예시 — [`day4/README.md`](day4/README.md) |
| 5일차 | `day5/mini_share.md` | 1교시 미니 프로젝트 마무리와 공유 글 틀 (4일차 끝에 채워 슬랙에) |
| | `day5/5_02_mes_erp` | 전력 × 생산(MES) → 제품 원가(ERP) |
| | `examples/` | 예제 프로젝트 8개(에이전트 팀, MCP 서버 포함)와 웹 검색 도구 — [`examples/README.md`](examples/README.md) |

3일차 전에는 `day3` 폴더에서 `docker compose up -d`를 실행해 둡니다(PostgreSQL과 가짜 AWS. 3일차에는 가짜 AWS의 S3만 씁니다).

## 폴더

| 폴더·파일 | 내용 |
|---|---|
| `download.sh` | 큰 파일 먼저 받기: Ollama와 모델(2교시), Docker 이미지와 화면 패키지(5교시) |
| `setup.sh` | 실습 준비 한 번에 (여러 번 실행해도 됨, 기록은 `setup.log`) |
| `check.py` | 개발환경 점검 `uv run check.py` — 맨 아래 요약 줄을 과정 슬랙 채널에 |
| `project/` | **팀 프로젝트**: 시작 안내, 강사의 본보기(`digital-twin/`), 팀 저장소를 만드는 명령, AI 규칙과 스킬이 든 틀.<br>우리 팀은 `project/team/`에서 일함(`bash project/start.sh`를 하면 생김) |
| `common/` | 노트북이 같이 쓰는 함수: 데이터 읽기, 요금 계산, LLM, 임베딩, 벡터 DB, 에이전트, 증류, 내 사양에 맞는 로컬 모델 고르기(`hardware`) |
| `tools/` | 수업용 데이터 생성기, 예측 점검(Hook용) |
| `data/` | 수업용 데이터(생성), RAG 문서, 증류 학습 자료.<br>프로젝트 데이터는 `data/power_daton/`, 공장 사진은 `data/tofu_daton/`과 `data/diecasting_daton/`, 줄이지 않은 원본은 `data/raw/`에(내 실습 서버에는 이미 들어 있음) |
| `.env` | LLM 설정과 API 키 (git에 올라가지 않음. 절대 공유하지 않기) |
| `.kiro/` | Kiro Steering 규칙, Hook 예시 |

## 안 될 때

표에 없으면 [막혔을 때](../guides/stuck-guide.md)의 순서대로 합니다.  
AI에게 물어보는 글과, 안 되는 것 없이 수업을 계속하는 길이 있습니다.

| 증상 | 해결 |
|---|---|
| `No such file or directory`, `Failed to spawn`, `No module named 'common'` | 다른 폴더에서 친 것입니다.<br>`cd ~/dongui-2026-winter-ai-camp-student/labs`를 친 뒤 같은 명령을 다시 |
| `NameError: name '...' is not defined` | 위쪽 셀을 아직 실행하지 않았습니다(커널을 다시 시작한 뒤에도 그렇습니다).<br>지금 셀을 고르고 메뉴 **Run → Run All Above Selected Cell**을 누른 뒤 다시 실행 |
| `setup.sh`가 `❌`로 멈춤 | 메시지대로 고친 뒤 `bash setup.sh` 다시.<br>안 되면 [막혔을 때](../guides/stuck-guide.md)의 순서대로 |
| `SyntaxError`, `No module named ...`, `externally-managed-environment` | `python3`·`pip`로 실행한 것입니다.<br>`uv run ...`으로 실행하거나 노트북은 `.venv` 커널로 |
| `[안내] ... 로컬 ollama(...)로 대신 답합니다` | 오류가 아닙니다.<br>`.env`에 키가 아직 없어 로컬 모델이 대신 답하는 중.<br>키를 넣으면(가이드 4-2) 사라집니다.<br>다른 모델로 하려면 노트북 첫 코드 셀에서 쓸 줄 맨 앞의 `# `을 지웁니다.<br>Kiro는 먼저 로그인합니다: [Kiro를 LLM처럼 쓰기](../guides/cli-llm-guide.md)를 봅니다 |
| 그 안내 뒤 `model 'gemma3:4b' not found` | 로컬 모델을 아직 안 받았습니다.<br>`bash download.sh` 다시(또는 `ollama pull gemma3:4b`) |
| API 키가 되는지 모르겠음, `400`·`401`·`403`·`429` 오류 | `uv run python -m common.keycheck` 또는 노트북 `day1/1_04_api_keys`.<br>까닭과 할 일이 나옵니다 |
| `.env`에 키를 넣었는데 반영이 안 됨 | 노트북 메뉴 Kernel → Restart Kernel 후 다시 실행 |
| 그 안내 뒤 `Connection error` | Ollama가 꺼져 있습니다.<br>`[안내]` 없이 이 글만 나오면 인터넷이 끊긴 것입니다(학교 Wi-Fi 로그인 확인).<br>macOS는 Ollama 앱 실행, Windows는 WSL2(Ubuntu) 터미널에서 `sudo systemctl start ollama`(`System has not been booted with systemd`가 나오면 창을 하나 더 열어 `ollama serve`).<br>또는 키를 넣기 |
| `LLMConfigError: GEMINI_API_KEY ...` | `provider="gemini"`처럼 직접 고른 셀입니다.<br>`.env`에 그 키를 넣기(가이드 4-2) |
| 노트북 셀이 `[*]`에서 오래 멈춤 | 로컬 모델을 처음 부르는 중입니다.<br>1~2분 기다리기 |
| `PostgreSQL에 연결할 수 없습니다`, `Could not connect to the endpoint URL` (3일차) | Docker Desktop을 켜고 labs 폴더에서 `(cd day3 && docker compose up -d)`.<br>`port is already allocated`가 나오면 노트북 3-2 맨 위의 **안 될 때** 표를 봅니다 |
| 그래프 한글이 네모(□)로 나옴 | 셀 맨 위의 `import koreanize_matplotlib`을 먼저 실행 |
| 폴더를 옮긴 뒤 이상함 | `rm -rf .venv` 후 `bash setup.sh` |
| `git pull`이 `Your local changes ... would be overwritten`으로 멈춤 | 내가 실행해 저장한 노트북과 새 자료가 겹쳤습니다.<br>`git stash`를 친 뒤 다시 `git pull` 합니다.<br>내가 고친 것은 따로 치워 둔 것이라 지워지지 않습니다.<br>예전에 고친 노트북을 다시 보려면 `git show stash@{0}:labs/day2/2_04_forecast.ipynb > ~/옛노트북.ipynb`처럼 따로 꺼냅니다(파일 이름은 내 것으로) |
| WSL에서 브라우저가 안 열림 | 터미널의 `http://localhost:8888/lab?token=...` 주소를 Windows 브라우저에 붙여 넣기 |

![JupyterLab의 Kernel 메뉴를 연 화면. Restart Kernel…로 커널을 다시 시작합니다](img/crop-kernel-restart.jpg)

▲ **빨간 네모**: 위쪽 메뉴에서 **Kernel**을 누르면 나오는 목록에서 **Restart Kernel…** 을 누릅니다(위 표의 "Kernel → Restart Kernel").
