# 4일차: 3계층 서비스 만들고 배포하기

React나 FastAPI를 배우는 시간이 아닙니다. **이미 돌아가는 서비스 템플릿**을 띄워 보고, Kiro에게 시켜 내 주제로 바꾼 뒤 인터넷에 배포합니다.

## 오늘 나오는 말 (한 줄 설명)

| 말 | 뜻 |
|---|---|
| git / GitHub | 파일의 바뀐 기록을 남기는 도구 / 그 기록을 인터넷에 올려 두는 곳. Vercel이 여기서 코드를 가져갑니다 |
| 배포 | 내 노트북에서 돌던 것을 인터넷 주소로 누구나 열 수 있게 올리는 것 |
| API | 프로그램끼리 주고받는 창구. 정해진 주소(`/api/usage`)로 요청하면 정해진 모양의 데이터를 돌려줍니다. 'API 키'는 Gemini처럼 남이 만든 API를 쓸 때 내는 열쇠입니다(우리 서비스의 API에는 키가 없습니다) |
| DB (PostgreSQL) | 표 모양 데이터를 넣어 두고 필요한 줄만 골라 꺼내 주는 프로그램. PostgreSQL은 그 프로그램의 이름입니다(노트북 3-2에서 벡터를 넣어 둔 것과 같은 프로그램) |
| Vercel | 화면과 API를 인터넷에 올려 주는 서비스. GitHub에 올린 코드를 가져가 자동으로 배포합니다 |
| Next.js / npm | 화면과 API를 한 묶음으로 만드는 도구 / 그 도구와 부품(패키지)을 설치하고 실행하는 명령(Python의 `uv`와 같은 자리) |
| `localhost` | '지금 이 컴퓨터 자신'을 가리키는 주소. `http://localhost:3000`은 내 노트북에서만 열립니다. 인터넷에 있는 서버에서는 내 노트북이 보이지 않습니다. 주소 끝의 `:3000`은 포트입니다. 한 컴퓨터 안에서 프로그램마다 따로 쓰는 문 번호입니다(화면 3000, DB 5432, 가짜 AWS 4566). 두 프로그램이 같은 번호를 함께 쓸 수는 없습니다(Docker에서는 `port is already allocated` 오류가 납니다) |
| 서버 | 요청을 받으면 답을 돌려주는 프로그램, 또는 그 프로그램이 켜져 있는 컴퓨터. '예측 서버'는 값을 보내면 예측 kW를 돌려주는 프로그램입니다. '키는 서버에만 둔다'는 사용자의 브라우저로 보내지 않는다는 뜻입니다 |
| 서버리스 | 서버 컴퓨터를 직접 켜 두지 않고, 요청이 올 때만 잠깐 실행되고 쓴 만큼만 내는 방식. 한동안 안 부르면 첫 요청은 몇 초 걸립니다(콜드 스타트). 고장이 아닙니다 |
| 환경변수 | 코드 밖에 두는 설정 값(키, 주소). 로컬은 `.env.local`, 배포는 Vercel 화면에 넣습니다. 밖에 두는 이유는 둘입니다. ① 같은 코드가 내 노트북에서는 Floci 주소를, 배포한 곳에서는 AWS 주소를 쓰도록 값만 갈아 끼우려고 ② 코드는 GitHub에 올라가지만 키는 올라가면 안 되어서 |
| fetch | 화면이 API 주소로 데이터를 달라고 요청하는 것 |
| Docker 이미지 / 컨테이너 | 프로그램과 그것이 도는 데 필요한 것을 통째로 담은 상자(그림이 아닙니다) / 그 상자를 켠 것. 이미지는 어디서나 똑같이 돕니다(CPU 종류만 맞추면 됩니다: 애플 칩·AWS Graviton은 arm64, 인텔·AMD는 x86) |
| 볼륨 | 컨테이너를 꺼도 데이터가 남도록 따로 두는 저장 공간. DB에 넣은 데이터가 여기에 있습니다 |
| ECR / Lambda / 함수 / 함수 URL | AWS의 이미지 보관소 / 요청이 오면 이미지를 실행하는 서버리스 서비스 / Lambda에 올린 프로그램 하나 / 그 함수를 부르는 인터넷 주소 |
| S3 / 버킷 / 역할 | AWS의 파일 저장소 / 그 안에서 파일을 담는 가장 큰 통 / "이 함수는 이 버킷을 읽어도 된다" 같은 허가 묶음(3계층에서 말하는 '역할'과는 다른 말입니다) |
| 에뮬레이터 (Floci) | 진짜 AWS 대신 내 노트북에서 AWS처럼 대답해 주는 프로그램(그래서 '가짜 AWS'라고도 부릅니다). 노트북 3-2에서 S3 흉내로 쓴 그 프로그램입니다. 오늘은 S3에 더해 이미지 보관소(ECR)와 Lambda도 흉내 냅니다 |
| Redeploy | 환경변수를 바꾼 뒤 Vercel에서 다시 배포하는 버튼 |
| HTTP 200 · 400 · 401·403 · 404 · 429 | 요청에 돌아오는 상태 숫자. 정상 / 보낸 내용이 잘못됨 / 허가가 없음 / 그런 주소가 없음 / 요청이 너무 많음 |

**번호 읽는 법**: 번호가 네 가지 나옵니다. ① 이 문서의 `1-1`, `2-1` ~ `2-7`은 **이 문서의 절 번호**이고 "2-2절"처럼 적었습니다. ② 앞 날의 노트북은 "노트북 2-4"처럼 적었습니다. ③ 서비스 검사(`/check` 화면, `npm run check`)에 나오는 `1-1` ~ `5-1`은 **검사 번호**이고 "검사 3-2"처럼 적었습니다. ④ 예측 서버 검사(`check_aws.py`)는 `1` ~ `10`번으로 따로 셉니다. 거기의 `6-1 모델 출처`와 ③의 `3-2 모델 출처`는 같은 것(모델을 S3에서 읽었는지)을 봅니다.

**검사 표시 읽는 법**: 검사 결과에는 표시가 네 가지 나옵니다. ✅는 통과, ❌는 고칠 것(바로 아래에 '고치는 법'이 나옵니다), ⚠️는 되긴 하지만 확인할 것, ⏭️는 건너뛴 것입니다(앞 검사가 안 됐거나 지금은 하지 않는 검사). ⏭️는 실패가 아닙니다. 예를 들어 1절의 Floci 검사에서는 `5 역할 권한`이 늘 ⏭️로 나옵니다(Floci는 권한 검사를 하지 않습니다). ❌가 여러 개면 맨 위 것부터 고칩니다. 뒤의 ❌는 앞의 것 때문인 경우가 많습니다.

## 서비스 구조 (3계층)

```
 [브라우저]  공장 에너지 대시보드
     │
 ① 화면 계층   Next.js (React)                       service/src/app/page.tsx, components/
     │  fetch
 ② API 계층    Vercel Functions (서버리스)           service/src/app/api/
     │           /api/usage   → DB 조회
     │           /api/predict → Lambda 예측 호출
     │           /api/chat    → LLM (Gemini·Upstage)
     │
 ③ 데이터·모델 계층
       PostgreSQL  ── 로컬: docker compose  /  배포: Neon
       예측 모델   ── Docker 이미지 → AWS Lambda (로컬: Floci)
       모델 파일   ── S3 (로컬: Floci). Lambda가 켜질 때 S3에서 받아 씀
```

**왜 나눠서 만들까요?**

- 따로 바꿀 수 있습니다. 화면을 고쳐도 모델은 그대로이고, 모델을 다시 학습해도 화면은 그대로입니다(1-1절에서 모델만 바꿔 봅니다).
- 예측 모델은 노트북 2-4에서 Python(scikit-learn)으로 만들었고, 화면·API는 TypeScript(Next.js)입니다. 그래서 모델은 Python이 도는 곳(Lambda)에 따로 두고, API가 주소(`PREDICT_URL`)로 부릅니다.
- 키와 DB 주소는 API 계층에만 둡니다. 브라우저(화면 계층)에는 보내지 않습니다.

**"예측하기"를 누르면 세 계층을 차례로 거칩니다.** ① 화면이 `/api/predict`를 부릅니다. ② API가 DB에서 예측에 넣을 값(어제·지난주 같은 시각의 전력, 직전 24시간 평균)을 꺼냅니다. ③ 그 값을 예측 서버(Lambda)에 보내고, 돌아온 예측 kW를 실제 값과 함께 화면에 보여 줍니다. 뒤에 나오는 검사 4-1(전체)이 이 길을 그대로 따라가 봅니다.

**무엇을 올리나**: 예측 모델은 노트북 2-4의 트리 모델에서 공휴일 피처만 뺀 것입니다(1시간 앞 예측). 그래서 4월 오차(MAE)가 노트북 2-4의 5.40kW가 아니라 5.60kW입니다. 4월 공장 전체 평균이 약 70kW이니 8%쯤 어긋나는 셈입니다. DB에는 노트북 2-1에서 본 1시간 단위 데이터 46,813행(설비 13대 × 약 3,600시간)을 넣습니다. 챗봇은 노트북 2-6처럼 집계한 숫자만 LLM에 줍니다.

| 계층 | 로컬(내 노트북) | 배포(인터넷) | 무료 여부 |
|---|---|---|---|
| 화면·API | `npm run dev` | Vercel (GitHub 연결) | Hobby 플랜 무료(개인·비상업) |
| DB | docker compose 의 PostgreSQL | Vercel 에서 만드는 DB (Neon 제공, 따로 가입 없음) | 무료 플랜 |
| 예측 모델 | Floci (로컬 AWS) | AWS Lambda | 과정 AWS 계정 |
| LLM | Ollama 또는 Gemini·Upstage | Gemini·Upstage | 무료 등급 |

### 같은 역할, 다른 선택지

| 역할 | 이 템플릿 | 오픈소스로 직접 | AWS에서 |
|---|---|---|---|
| 화면·API 호스팅 | Vercel | Next.js를 Docker로 직접 실행 | Amplify Hosting, Lambda + API Gateway |
| DB (PostgreSQL) | Vercel DB (Neon 제공) | PostgreSQL 직접 설치, Neon·Supabase (오픈소스) | RDS for PostgreSQL, Aurora Serverless v2 |
| 예측 모델 서버 | Lambda (Docker 이미지) | Docker 컨테이너 직접 실행 | Lambda, ECS·Fargate |
| 파일 저장 (모델 파일) | S3 (로컬은 Floci) | Floci (로컬 AWS 에뮬레이터), MinIO 대체품 | S3 |

Neon은 쓰지 않을 때 자동으로 멈추고 요청이 오면 켜지는 **서버리스 PostgreSQL**입니다(Apache-2.0 오픈소스). Vercel 화면에서 만들면 Vercel 계정만으로 쓸 수 있습니다. AWS에서 가장 비슷한 것은 Aurora Serverless v2입니다.

## 1. 로컬에서 띄우기 (약 10분)

진짜 AWS에 올리기 전에 Floci(가짜 AWS)로 먼저 해 봅니다. 돈이 들지 않고, 틀려도 같이 쓰는 계정의 남의 것을 건드리지 않습니다. 명령은 진짜 AWS와 같고 주소만 달라서, 여기서 통과하면 2절에서 같은 방법으로 올립니다.

준비: 1일차 세팅(Docker Desktop, Node.js, uv)이 끝나 있어야 합니다. 아래를 위에서부터 그대로 실행합니다.
처음 실행은 내려받는 것이 많습니다(Lambda 기본 이미지와 Python 패키지, `npm install`을 합쳐 1GB 안팎). **연휴에 집에서 한 번 돌려 두면** 수업 때는 몇 초면 됩니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
git pull                                    # 바뀐 자료 받기 (오류가 나면 맨 아래 '문제 해결')
(cd day3 && docker compose down)            # 3일차 것을 끄기 (Floci 포트 4566이 겹침)
(cd day4 && docker compose up -d --wait)    # PostgreSQL + Floci 실행 (준비될 때까지 기다림)
uv run python day4/db/load_to_postgres.py   # DB에 넣기 (약 4초)
bash day4/lambda/deploy_floci.sh            # 예측 모델 Lambda 배포 (처음 2~3분, 다음부터 약 13초)
uv run python day4/lambda/check_aws.py      # 예측 서버 검사 → 전부 ✅ 면 마지막 PREDICT_URL=... 줄을 복사

cd day4/service
cp .env.example .env.local                  # 설정 파일 만들기
#   .env.local 을 열어 PREDICT_URL 과 LLM 키를 넣는다 (키가 없으면 LLM_PROVIDER=ollama, gemma3:1b 를 쓰는 사람은 OLLAMA_MODEL=gemma3:1b 도)
npm install
npm run dev                                 # http://localhost:3000
# 터미널을 하나 더 열어서:
#   cd ~/dongui-2026-winter-ai-camp-student/labs/day4/service && npm run check    # 설정·DB·예측·LLM 계층별 검사
```

> **Gemini 키 이름 주의**: 노트북(`labs/.env`)에서는 `GEMINI_API_KEY`, 이 서비스(`.env.local`, Vercel)에서는 **`GOOGLE_GENERATIVE_AI_API_KEY`** 입니다. 값은 같은 키를 넣습니다.

확인할 것

| 화면 | 정상이면 |
|---|---|
| 공장 전체 전력 | 그래프와 설비별 표가 나옴 (역률 80% 미만은 주황색) |
| 사용량 예측 | "예측하기" → 예측 kW 와 실제 kW (2025-04-09 14시: 예측 121.8, 실제 126.8) |
| 예측 아래 "모델:" 줄 | `s3://power-models/models/` (S3에서 모델을 받음) |
| 챗봇 (화면 제목은 "에너지 도우미") | "지난주 전기를 가장 많이 쓴 설비는?" → 표와 같은 답 |
| http://localhost:3000/check | 계층별 검사가 모두 ✅ (LLM은 "LLM까지 검사" 버튼) |

역률 칸의 주황색 기준 80%는 이 화면에서 정한 선입니다(`components/UsagePanel.tsx`). 요금 할증을 따질 때 쓰는 90%(노트북 2-2)로 하면, 처음 열리는 주(4/7 ~ 4/13)에는 13대 중 12대가 주황색이 되어 눈에 띄게 낮은 설비를 가려낼 수 없습니다. 80%로는 4대가 남습니다.

### 1-1. 모델만 바꾸기: S3 연동 (약 1분)

수업에서는 3교시에 합니다. Docker 이미지가 무엇인지 본 다음입니다. 연휴에 미리 해 볼 때는 이어서 해도 됩니다.

예측 모델 파일(`model.joblib`)은 Docker 이미지 안에도 있지만, 배포 스크립트가 **S3에도 올려 두고** Lambda는 켜질 때 S3에서 받아 씁니다.
그래서 모델을 다시 학습했을 때 **이미지를 새로 만들지 않고 S3에 올리기만 하면** 예측 서버가 바뀝니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
MAX_ITER=50 bash day4/lambda/update_model.sh    # 일부러 덜 배운 모델 → 4월 오차 5.60 → 약 7.03kW
bash day4/lambda/update_model.sh                # 원래 설정으로 되돌리기
```

화면에서 "예측하기"를 다시 누르면 예측값과 "모델: ... 학습 시각"이 바뀝니다(2025-04-09 14시: 121.8 → 117.3kW).

`MAX_ITER`는 트리 모델이 나무를 더해 가며 배우는 횟수입니다(원래 300). 50으로 줄이면 덜 배워서 4월 오차(MAE)가 5.60 → 7.03kW로 커집니다. 4월 공장 전체 평균 약 70kW에 견주면 8%쯤 어긋나던 것이 10%쯤으로 늘어난 것입니다. 5.60kW는 노트북 2-4의 모델(5.40kW)에서 공휴일 피처만 뺀 모델의 값입니다.

| 무엇을 | 어디에 | 바꿀 때 |
|---|---|---|
| 예측 코드(`app.py`), 패키지 | Docker 이미지 → ECR | `deploy_floci.sh` (이미지 다시 만들기, 처음 2~3분) |
| 모델 파일(`model.joblib`) | S3 `power-models/models/` | `update_model.sh` (약 1분) |

## 2. 인터넷에 배포하기

1절에서 쓴 `http://localhost:3000`(화면), DB, Floci는 모두 내 노트북 안에 있습니다. `localhost`는 '지금 이 컴퓨터 자신'을 가리키는 주소라서, 인터넷에 있는 Vercel에서는 내 노트북이 보이지 않습니다. 그래서 내 노트북에 있던 것을 인터넷 쪽에 한 번씩 더 만듭니다. 예측 서버는 AWS에(2-1절), DB는 Neon에(2-5절), 키와 주소는 Vercel 환경변수에(2-6절) 둡니다.

순서가 중요합니다. **AWS(예측 서버) → 검사 → 내 노트북에서 AWS에 붙여 테스트 → Vercel** 순서로 갑니다.
한 단계씩 검사를 통과한 뒤 다음으로 넘어가면, 안 될 때 어디가 문제인지 바로 압니다.

```
 2-1 AWS에 예측 서버 올리기 ──▶ 2-2 AWS 검사 (check_aws.py)
                                      │ 전부 ✅
 2-3 내 노트북 서비스 + AWS 예측 서버 ──▶ 검사 (/check, npm run check)
                                      │ 전부 ✅
 2-4 GitHub ─▶ 2-5 Vercel + DB ─▶ 2-6 환경변수 ─▶ 2-7 Vercel 검사 (/check, npm run check -- 주소)
```

### AWS 계정은 다 같이 씁니다

과정 AWS 계정 하나를 수강생 모두가 같이 씁니다. 그래서 **내 자원에는 강사가 정해 준 내 이름(예: `s07`)이 붙습니다.**

| 무엇 | 이름 | 누가 만드나 |
|---|---|---|
| 내 예측 함수 | `power-predict-s07` | 나 (`deploy_aws.sh`) |
| 내 모델 파일 | `s3://power-predict-models-…/models/s07/` | 나 |
| 모델 파일 버킷, 실행 역할, 공용 이미지 | `power-predict-models-…`, `power-predict-lambda-role`, `power-predict:course-arm64` | 강사 (수업 전에 미리) |

- Docker 이미지(약 1.3GB)는 강사가 한 번만 올려 두고 다 같이 씁니다. 모두가 각자 올리면 강의실 인터넷이 멈춥니다. 이미지를 만들고 올리는 과정은 1절의 Floci에서 이미 해 봤습니다.
- **이름은 강사가 정해 준 그대로.** 스크립트는 내 이름이 붙은 것만 만들고 지웁니다. 같은 계정이라 이름을 잘못 넣으면 남의 함수·모델을 덮어쓸 수 있습니다.
- 동시에 부를 수 있는 함수 개수에는 계정 전체 한도가 있습니다. 수업 중 `429`나 `TooManyRequests`가 나오면 잠시 뒤 다시 하고, 계속되면 강사에게 알려 주세요.

### 2-1. AWS에 예측 서버 올리기 (약 2분)

먼저 AWS 로그인. 강사가 알려 준 방법으로 합니다(`aws configure` 또는 `aws sso login`). 키는 채팅·슬랙에 붙여 넣지 않습니다.
SSO로 로그인할 때 `aws configure sso`에서 프로필 이름을 물으면 **`default`** 로 넣습니다(다른 이름으로 만들었다면 터미널마다 `export AWS_PROFILE=그이름`).
Windows(Ubuntu 창)에서 브라우저가 저절로 열리지 않으면 `aws sso login --use-device-code`로 하고, 화면에 나온 주소와 코드를 Windows 브라우저에 넣습니다.

```bash
aws sts get-caller-identity               # 계정 번호가 나오면 로그인 된 것
cd ~/dongui-2026-winter-ai-camp-student/labs
STUDENT=s07 bash day4/lambda/deploy_aws.sh   # s07 자리에 내 이름. 다음부터는 STUDENT= 생략 가능
```

스크립트가 하는 일: 모델 파일을 S3의 내 폴더에 올림 → 공용 이미지로 내 Lambda 함수를 만듦 → 함수 URL을 엶 → **바로 검사(2-2절)까지** 돌림.

- `app.py`를 고쳐서 내 이미지를 쓰고 싶으면 `BUILD=1 bash day4/lambda/deploy_aws.sh` (처음 3~5분. 내 이름의 저장소에 올라감).
- 모델만 다시 학습해서 바꾸려면 `TARGET=aws bash day4/lambda/update_model.sh` (이미지는 그대로, 약 1분).
- Kiro에게 "power-predict-s07 Lambda 함수의 상태와 함수 URL 을 aws 명령으로 확인해 줘"처럼 시킬 수 있습니다(Kiro가 터미널에서 `aws lambda ...`를 실행. 1일차에 연결한 aws-knowledge MCP는 AWS 문서 검색용).
  Windows는 1일차에 Kiro 터미널 기본값을 **Ubuntu-24.04 (WSL)** 로 맞춰 두었어야 Kiro가 `aws`·`npm`·`uv`를 Ubuntu에서 실행합니다([Kiro 가이드 3단계](../../guides/kiro-setup-guide.md#windows-kiro가-ubuntuwsl2를-쓰게-맞추기)). Kiro가 "`aws` 용어가 ... 인식되지 않습니다"라고 하면 그 설정이 빠진 것입니다(`Ctrl + Shift + P` → Terminal: Select Default Profile).

### 2-2. AWS 검사

`deploy_aws.sh` 마지막에 자동으로 돌지만, 언제든 따로 돌릴 수 있습니다.

```bash
TARGET=aws uv run python day4/lambda/check_aws.py
```

```
✅ 1 로그인 — 계정 1234… · (내 로그인 이름)
✅ 2 Lambda 함수 — 상태 Active/Successful · arm64 · 메모리 1024MB · 제한 30초
✅ 3 이미지 — power-predict:course-arm64
✅ 4 S3 모델 파일 — s3://power-predict-models-…/models/s07/
✅ 5 역할 권한(S3 읽기) — power-predict-lambda-role: allowed
✅ 6 직접 호출 — 예측 121.82 kW · 오차(MAE) 5.6 · 학습 …
✅ 6-1 모델 출처 — s3://power-predict-models-…/models/s07/
✅ 7 함수 URL 설정 — https://….lambda-url.ap-northeast-2.on.aws/ · 인증 NONE
✅ 8 함수 URL 호출 (인터넷에서처럼) — HTTP 200
✅ 9 잘못된 입력 거르기 — HTTP 400 (400 이 정상)
✅ 10 동시 실행 한도 — 계정 전체 …개

PREDICT_URL=https://….lambda-url.ap-northeast-2.on.aws/     ← 이 줄을 복사
```

❌가 나오면 **위에서 처음 나온 ❌부터** 고칩니다. 줄마다 "고치는 법"이 같이 나옵니다.

| 처음 ❌ (`check_aws.py`의 번호) | 뜻 | 고치는 법 |
|---|---|---|
| 1 로그인 | AWS에 로그인이 안 됨 | `aws configure` 또는 `aws sso login` 후 `aws sts get-caller-identity` |
| 2 Lambda 함수 | 내 함수가 없거나 아직 준비 중 | 1~2분 뒤 다시. 계속이면 `deploy_aws.sh` 다시 |
| 4 S3 모델 파일 | 내 폴더에 모델이 없음 | `deploy_aws.sh` 다시. 권한 오류면 강사에게 |
| 5 역할 권한 | 함수가 S3를 읽을 수 없음 | 강사에게 (공용 역할 권한) |
| 6 직접 호출 | 함수 안에서 오류 | 같이 나온 로그를 보고, `app.py`를 고쳤다면 되돌리거나 `BUILD=1`로 다시 |
| 6-1 모델 출처 ⚠️ `image` | 예측은 되지만 S3 모델을 못 읽음 | 4·5번 확인. 이대로면 `update_model.sh`로 바꾼 모델이 반영되지 않음 |
| 8 함수 URL 호출 `403` | 공개 호출 권한이 빠짐 | `deploy_aws.sh` 다시, 계속이면 강사에게 |
| 6·8 `429` / `TooManyRequests` | 계정 전체 동시 실행 한도 초과 | 잠시 뒤 다시, 계속이면 강사에게 |

### 2-3. 내 노트북 서비스를 AWS 예측 서버에 붙여 테스트

Vercel에 올리기 전에, 1절에서 띄운 내 노트북 서비스가 **AWS 예측 서버**를 부르게 바꿔서 확인합니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs/day4/service
#   .env.local 의 PREDICT_URL 을 2-2절에서 복사한 AWS 주소로 바꾸기 (Floci 주소는 지우기)
#   1절의 npm run dev 가 켜져 있으면 그대로 둡니다(.env.local 을 저장하면 자동 반영). 꺼져 있으면 npm run dev
#   다른 터미널에서:
cd ~/dongui-2026-winter-ai-camp-student/labs/day4/service && npm run check    # 계층별 검사
```

브라우저로 http://localhost:3000/check 를 열어도 같은 검사를 봅니다. **LLM까지 검사** 버튼은 LLM을 실제로 한 번 부릅니다.

| 검사 번호 | 검사 | 보는 것 |
|---|---|---|
| 1-1~1-3 | 설정 | `DATABASE_URL`, `PREDICT_URL`, LLM 키가 있는지 (값은 보여 주지 않음) |
| 2-1~2-2 | 데이터 | DB 연결, 표와 행 수 (로컬 46,813행) |
| 3-1~3-2 | 모델 | 예측 서버 호출, 모델을 S3에서 읽었는지 |
| 4-1 | 전체 | 화면의 "예측하기"와 같은 길: DB → 피처 → Lambda (2025-04-09 14시: 예측 121.8, 실제 126.8) |
| 5-1 | LLM | `--llm` 또는 버튼을 눌렀을 때만 실제 호출 |

표시(✅ ❌ ⚠️ ⏭️) 읽는 법은 맨 위 '검사 표시 읽는 법'에 있습니다. 여기서도 ❌가 여러 개면 맨 위 것부터 고칩니다. 5-1은 시키지 않으면 ⏭️로 나오는 것이 정상입니다.

검사 `3-2 모델 출처`가 `s3://power-predict-models-…/models/s07/`이면 AWS 예측 서버에 붙은 것입니다. 화면에서 "예측하기"를 눌러 봐도 됩니다.

### 2-4. GitHub에 올리기

`service` 폴더를 **내 프로젝트 폴더로 복사해** 나만의 비공개 저장소로 올립니다. 이후 미니 프로젝트도 이 폴더에서 합니다.

처음 한 번, GitHub 계정(https://github.com 무료 가입)과 터미널 로그인이 필요합니다. 연휴에 미리 해 뒀다면 건너뜁니다(`gh auth status`로 확인).

```bash
brew install gh          # GitHub 명령 도구 (macOS·WSL 모두 Homebrew로)
gh auth login            # GitHub.com → HTTPS → Login with a web browser → 화면의 코드를 브라우저에 입력
```

```bash
cp -r ~/dongui-2026-winter-ai-camp-student/labs/day4/service ~/my-energy-service
cd ~/my-energy-service
git init && git add . && git commit -m "첫 배포"
gh repo create my-energy-service --private --source=. --push
```

- `.env.local`, `node_modules`는 올라가지 않습니다(`.gitignore`). **키가 GitHub에 올라가면 바로 폐기(발급한 곳에서 그 키를 삭제)하고 새로 발급**하세요. 삭제하는 곳은 [정리 가이드](../../guides/cleanup-guide.md) 2절 ③에 있습니다.
- Kiro에게 "이 폴더를 GitHub 비공개 저장소로 올려 줘"라고 시켜도 됩니다(`gh auth login`은 먼저 해 둡니다).

### 2-5. Vercel에서 가져오고 DB 만들기

아래 화면은 강사가 실제로 배포하며 찍은 것입니다(계정 이름 등은 가림). 버튼 위치는 Vercel이 화면을 바꾸면 조금 달라질 수 있습니다.

**① 가져오기(Import)**: https://vercel.com 에 GitHub 계정으로 가입(Hobby, 무료) → **Add New → Project** → 2-4절에서 만든 저장소 옆 **Import**.

![Vercel 저장소 가져오기](img/vercel-01-import.jpg)

- 목록에 내 저장소가 없으면 아래 **Adjust GitHub App Permissions** → GitHub 화면에서 **Only select repositories**에 내 저장소를 추가하고 **Save**.

**② 설정 확인 후 Deploy**: Framework(Application Preset)는 **Next.js**로 자동 인식됩니다. Root Directory는 그대로(`./`), 환경변수는 비운 채 **Deploy**.

![프로젝트 설정](img/vercel-02-configure.jpg)

- 처음이면 **이메일 본인 확인**(6자리 코드)이나 **2FA(2단계 로그인) 안내** 창이 뜰 수 있습니다. 코드는 가입 메일에서 확인하고, 2FA 안내는 나중에 해도 됩니다(Remind Me).
- 30초~1분이면 **Deployed to Production**. 아직 DB가 없어 미리보기에 "DB에 연결하지 못했습니다"가 보이는 게 정상입니다. 미리보기 그림의 한글이 네모로 깨지는 건 Vercel 미리보기 문제이고 실제 사이트는 정상입니다.

![첫 배포 완료](img/vercel-03-deployed.jpg)

**③ DB 만들기**: **Continue to Project** → 왼쪽 **Storage** → **Create Database** → **Neon** → Continue.

![Storage에서 Neon 고르기](img/vercel-04-storage-neon.jpg)

- 약관 **Accept and Create** → 지역(Region)은 **Washington, D.C.(기본값) 그대로**(Vercel 서버가 있는 곳이라 가장 빠름) → **Managed Better Auth는 끔** → **Free** 플랜 → Continue → 이름(예: `energy-db`) → **Create**.

![Neon 설정과 무료 플랜](img/vercel-05-neon-plan.jpg)

- 다 만들면 **Connect a Project** 창이 나옵니다. Project가 내 프로젝트인지 보고, **Connection Name은 비운 채** **Connect**. (이름을 넣으면 변수 이름 앞에 붙어서 `DATABASE_URL`을 못 찾습니다)

![프로젝트에 연결](img/vercel-06-neon-connect.jpg)

**④ Neon에 데이터 넣기**: 연결되면 DB 화면이 나옵니다. **.env.local** 탭에서 **Show secret**을 누르고 `DATABASE_URL=` 뒤의 값(`postgresql://`로 시작)을 복사합니다.

![DB 화면의 연결 주소](img/vercel-07-neon-env.jpg)

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
uv run python day4/db/load_to_postgres.py --ask    # 복사한 주소를 붙여 넣고 Enter (화면에 안 보임)
```

`완료: 46,813행`이 나오면 성공입니다. 주소는 비밀번호가 들어 있으니 채팅·슬랙에 붙여 넣지 않습니다.

### 2-6. 환경변수 넣고 다시 배포

프로젝트 왼쪽 **Environment Variables**. Neon이 넣은 변수가 이미 20개쯤 있습니다(`DATABASE_URL`, `PG…`, `POSTGRES_…`, `AWS_…` 등). **우리 앱은 `DATABASE_URL`만 씁니다. 나머지는 지우지 말고 그대로 둡니다.**

![Neon이 넣은 환경변수](img/vercel-08-env-list.jpg)

**Add Environment Variable**로 아래를 넣습니다. 수업에서는 두 번에 나눠 넣습니다.

- **4교시**: `PREDICT_URL` 한 줄 → Redeploy → 2-7절의 검사. 이때는 검사 번호로 설정 1-1·1-2, 데이터 2-1·2-2, 모델 3-1·3-2, 전체 4-1이 ✅이고 **LLM 칸(1-3 ❌, 5-1 ⏭️)만** 남는 것이 정상입니다. 검사 1-1이나 2-x가 ❌면 DB 연결(2-5절)부터 다시 봅니다.
- **5교시**: `LLM_PROVIDER`와 LLM 키 → Redeploy → `--llm`까지 검사하면 전부 ✅.

| 이름 | 값 | Type |
|---|---|---|
| `LLM_PROVIDER` | `gemini` (또는 `upstage`. Vercel 에서는 `ollama` 불가) | Config |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini 키 (노트북 `.env`의 `GEMINI_API_KEY`와 **이름이 다름**) | **Secret** |
| `UPSTAGE_API_KEY` | Upstage 키 (Upstage 를 쓸 때만) | Secret |
| `PREDICT_URL` | 2-2절의 AWS 함수 URL (`…on.aws/`). **Floci 주소(localhost)는 Vercel에서 못 부릅니다** | Config |
| `DATABASE_URL` | Neon 이 자동으로 넣음 (직접 넣지 않음) | |

`ollama`를 쓸 수 없는 것과 Floci 주소를 부를 수 없는 것은 같은 이유입니다. Ollama도 Floci도 내 노트북 안(`localhost`)에서만 돕니다.

![LLM_PROVIDER 넣기 (Config)](img/vercel-09-add-env.jpg)

![키 넣기 (Secret: 저장하면 다시 볼 수 없음)](img/vercel-10-add-key.jpg)

환경변수는 **다시 배포해야** 적용됩니다. **Deployments** → 맨 위 배포의 **⋯** → **Redeploy** → 창에서 **Redeploy**.

![Redeploy 메뉴](img/vercel-11-redeploy-menu.jpg)

![Redeploy 창. Assigned domains의 주소(프로젝트이름.vercel.app)가 내 사이트 주소](img/vercel-12-redeploy.jpg)

### 2-7. Vercel 검사

Vercel이 준 주소 뒤에 `/check`를 붙여 엽니다. 예: `https://my-energy-service.vercel.app/check`
터미널에서도 같은 검사를 할 수 있습니다.

```bash
cd ~/my-energy-service
npm run check -- https://my-energy-service.vercel.app          # 주소는 내 것으로
npm run check -- https://my-energy-service.vercel.app --llm    # LLM 까지
```

맨 위의 `[검사 대상]`이 `Vercel`인지 확인합니다. ❌가 나오면 처음 나온 것부터 고칩니다.

아래는 강사가 AWS 예측 서버를 연결하기 전에 찍은 결과입니다. 설정·DB·LLM은 ✅, `PREDICT_URL`이 없어 예측 쪽만 ❌/⏭️입니다. 2-2절의 AWS 주소를 넣고 Redeploy하면 전부 ✅가 됩니다.
수업 순서대로 하면 4교시 끝에는 반대로 **예측은 ✅, LLM 칸만 ❌/⏭️** 입니다. 5교시에 LLM 키를 넣으면 전부 ✅가 됩니다.

![/check 결과 (예측 서버 연결 전)](img/vercel-13-check.jpg)

배포한 사이트. 그래프·표는 Neon의 데이터, 오른쪽 챗봇은 Gemini가 답합니다.

![배포한 사이트와 챗봇](img/vercel-14-site.jpg)

#### Kiro에게 브라우저로 확인시키기 (playwright / Aside MCP)

1일차에 연결한 **playwright MCP**로 배포한 사이트를 Kiro가 직접 열어 보게 할 수 있습니다. 로그인이 필요한 Vercel 대시보드까지 맡기려면 **Aside MCP**(선택, [Kiro 가이드 6-6](../../guides/kiro-setup-guide.md))를 씁니다.

| 하고 싶은 일 | 쓸 것 | Kiro에게 |
|---|---|---|
| 내 사이트 `/check`의 ❌ 확인 | playwright | "https://내-주소.vercel.app/check 를 열어 ❌ 항목과 고치는 법을 표로 정리해 줘" |
| 화면이 잘 나오는지 | playwright | "내 사이트를 열어 그래프와 표가 보이는지, 챗봇에 '지난주 가장 많이 쓴 설비'를 물어 답을 알려 줘" |
| Vercel 설정 확인 | Aside | "Vercel 대시보드에서 my-energy-service 의 환경변수 이름 목록과 최근 배포 상태를 알려 줘" |

- Aside는 **내 계정으로** 움직입니다. 환경변수 값 보기, 삭제, 결제, 권한 변경은 시키지 않습니다. 이메일 인증 코드·GitHub 권한 허용·비밀번호는 사람이 직접 합니다(강사 시험 때도 이 단계는 사람이 했습니다).
- 화면 캡처를 자료에 쓸 때는 계정 이름·이메일·다른 프로젝트 이름이 찍히지 않게 가립니다.

> 템플릿 챗봇은 **4/7~4/13 설비별 합계만** 알고, 모르는 건 "모른다"고 답하게 만들었습니다(지어내지 않게). "4월 9일 사용량"처럼 범위 밖을 물으면 모른다고 합니다. 일별 데이터도 알게 하는 것이 미니 프로젝트 과제 예시입니다(조회 함수를 하나 더 만들어 그 결과를 instructions(챗봇에게 미리 주는 역할과 조건. 노트북 2-3의 `ROLE`과 같은 자리)에 넣는 방식으로. LLM이 SQL을 직접 쓰게 하지는 않습니다. 3절 참고).
>
> ![범위 밖(4월 9일)을 물으면 모른다고 답하는 화면](img/vercel-15-chat-out-of-range.jpg)

| 처음 ❌ (검사 번호) | 흔한 원인 | 고치는 법 |
|---|---|---|
| 1-1 `DATABASE_URL` 없음 / localhost | Neon을 프로젝트에 연결하지 않음, 또는 로컬 주소를 손으로 넣음 | Storage에서 Connect, 손으로 넣은 값은 지우고 Redeploy |
| 1-2 `PREDICT_URL` Floci 주소 | `.env.local` 값을 그대로 복사함 | 2-2절의 `…on.aws/` 주소로 바꾸고 Redeploy |
| 1-3 LLM 키 없음 / `ollama` | 키 이름이 다름(`GEMINI_API_KEY`가 아님) | `GOOGLE_GENERATIVE_AI_API_KEY`로 넣고 Redeploy |
| 2-2 DB 데이터 없음 | Neon에 아직 안 넣음 | 2-5절의 ④ (`load_to_postgres.py --ask`) |
| 3-1 예측 서버 `403` | 주소가 잘렸거나 공개 권한 문제 | 주소를 끝까지 다시 복사, labs 폴더에서 `TARGET=aws uv run python day4/lambda/check_aws.py` |
| 5-1 LLM `API key not valid` | 키가 틀림 또는 폐기됨 | 새 키로 바꾸고 Redeploy |
| `npm run check`가 `401`/`403` | 미리보기 주소(`…-git-…vercel.app`)는 Vercel 로그인이 막음 | Production 주소(`프로젝트이름.vercel.app`)로 검사 |
| `npm run check`가 `404` | `/check`가 없는 예전 코드가 배포됨 | `git push` 했는지, Vercel 배포가 끝났는지 |

**환경변수를 바꾸면 꼭 Redeploy** 해야 반영됩니다. 검사가 전부 ✅이면 Vercel 주소를 휴대폰으로 열어 봅니다.

## 3. 키 관리 규칙

API 키는 비밀번호와 같습니다. 새면 남이 내 이름으로 LLM을 써서 내 한도가 줄고, 유료 키라면 요금이 내 앞으로 나옵니다. 그래서 아래를 지킵니다.

- 키는 **`.env.local`(로컬)과 Vercel 환경변수(배포)** 에만 둡니다. 코드, 노트북, 슬랙, GitHub 에 붙여 넣지 않습니다.
- 키는 **API 계층(서버)** 에서만 읽습니다(`src/lib/llm.ts`. `/api/chat`이 불러 씁니다).
- **키 이름 앞에 `NEXT_PUBLIC_`을 붙이지 않습니다.** 그 이름이 붙은 값은 브라우저로 내려가 누구나 볼 수 있습니다. 화면 코드(`components/`)에 키 글자를 직접 적는 것도 마찬가지입니다. Kiro가 "화면에서 키가 안 읽힌다"며 이렇게 고치려 하면 받아들이지 않습니다.
- **챗봇에 DB를 붙일 때는 정해진 조회 함수만** 부르게 합니다(`src/lib/power.ts`처럼). LLM이 SQL을 직접 만들어 실행하게 하면, 채팅창에 "표를 지워"라고 쓰는 것만으로 DB가 지워질 수 있습니다(Vercel이 넣어 준 `DATABASE_URL`은 지우기까지 되는 계정입니다).
- 배포한 주소는 누구나 열 수 있습니다. **원본 데이터는 올리지 말고 집계 결과만** 보여 줍니다.
- AWS 자원은 **1/15 발표가 끝난 뒤에** 지웁니다: `bash day4/lambda/cleanup_aws.sh` (내 이름이 붙은 것만 지움). 오늘 지우면 내 Vercel 사이트의 예측이 멈춥니다. 공용 자원은 강사가 발표 뒤에 지웁니다. 키 삭제, Vercel 사이트와 DB까지 포함한 전체 순서는 [정리 가이드](../../guides/cleanup-guide.md) 2절에 있습니다.

## 4. 개인 미니 프로젝트: Kiro로 바꾸기

미니 프로젝트는 2-4절에서 복사한 **`~/my-energy-service`** 폴더에서 합니다(실습 저장소의 `labs/day4/service`가 아닙니다. `.env.local`도 함께 복사되어 있습니다). 1절에서 켠 `npm run dev`는 예전 폴더의 것이니 그 창에서 `Ctrl + C`로 끄고, `cd ~/my-energy-service && npm run dev`로 다시 켭니다. 그래야 고친 것이 http://localhost:3000 에 바로 보입니다. Kiro도 이 폴더를 엽니다.

먼저 Kiro **Specs**로 무엇을 바꿀지 정하고(요구사항 → 설계 → 작업), 작업 목록대로 Kiro에게 시킵니다. 예:

| 바꾸고 싶은 것 | Kiro에게 |
|---|---|
| 그래프 | "공장 전체 대신 설비를 골라 볼 수 있게 드롭다운을 추가해 줘" |
| 새 API | "/api/cost 를 만들어 시간대별 요금(경부하·중간·최대부하)을 계산해 줘. 단가는 ~/dongui-2026-winter-ai-camp-student/labs/common/tariff.py 와 같게" |
| 예측 | "예측 화면에서 하루 24시간을 한 번에 예측해 그래프로 보여 줘. 예측 서버는 24번 따로 부르지 말고 `instances`에 24개를 담아 한 번만 불러 줘" |
| 챗봇 | "챗봇이 역률이 낮은 설비를 물으면 표의 숫자로 답하게 instructions 를 고쳐 줘" |
| 디자인 | "카드 색과 글자 크기를 공장 관제 화면처럼 바꿔 줘" |

> 예측 서버(Lambda)는 계정 전체가 같이 쓰는 **동시 실행 한도**가 있습니다. 한 화면이 예측을 24번 동시에 부르면 다른 사람의 예측까지 `429`로 막힙니다. 여러 건은 꼭 `{"instances": [...]}` 한 번으로 보냅니다(`lambda/app.py`가 이미 받습니다).

바꾼 뒤 `npm run build` 가 통과하는지 확인하고 GitHub 에 올리면(`git add . && git commit -m "바꾼 내용" && git push`) Vercel 이 자동으로 다시 배포합니다. 배포가 끝나면 `npm run check -- https://내-주소.vercel.app` 로 다시 검사합니다.

Specs를 처음 써 본다면 [`specs-example/`](specs-example/)의 예시(드롭다운 추가)를 Kiro 프로젝트의 `.kiro/specs/` 에 복사해 보고 시작하세요.

끝나면 [`../day5/mini_share.md`](../day5/mini_share.md)의 틀을 채워 **수업이 끝나기 전에** 슬랙 `#미니프로젝트` 채널에 올립니다. 내일(5일차) 1교시에 **올린 순서대로** 한 사람씩 보여 줍니다. 배포까지 못 했으면 로컬 화면 캡처나 Spec 문서를 붙여 올립니다.

## 5. 수업이 끝나면: 끄기

끄기만 합니다. 지우는 것은 1/15 발표 뒤에 [정리 가이드](../../guides/cleanup-guide.md)대로 합니다.

1. labs 폴더에서 `bash cleanup.sh`를 실행합니다. 3·4일차 Docker 컨테이너를 끄고, 아직 켜져 있는 것을 알려 줍니다. 지우는 것은 없습니다.

   ```bash
   cd ~/dongui-2026-winter-ai-camp-student/labs
   bash cleanup.sh
   ```

2. 알려 준 것을 끕니다. `npm run dev`는 그 창에서 `Ctrl + C`, JupyterLab은 `Ctrl + C` 두 번, Docker Desktop은 고래 아이콘 → Quit Docker Desktop.
3. (Windows만) Docker Desktop을 끈 뒤 PowerShell에서 `wsl --shutdown`을 실행하면 WSL이 잡고 있던 메모리가 바로 돌아옵니다. 열려 있는 Ubuntu 창이 모두 닫히니 하던 일을 저장한 뒤에 합니다.

- **DB에 넣은 데이터는 남습니다.** 컨테이너를 꺼도 볼륨(데이터를 따로 두는 저장 공간)에 남아 있습니다.
- **가짜 AWS(Floci)에 올린 것은 사라집니다.** 다시 켠 뒤 내 노트북의 Floci로 예측하려면 `bash day4/lambda/deploy_floci.sh`를 한 번 더 실행합니다. 끝에 나오는 `PREDICT_URL=` 주소는 전과 같아서 `.env.local`은 그대로 둡니다(다르게 나오면 그 줄로 바꿉니다). `.env.local`의 `PREDICT_URL`을 AWS 주소로 바꿔 두었다면(2-3절) 할 일이 없습니다.
- **다시 켤 때**는 Docker Desktop을 켜고 labs 폴더에서 `(cd day4 && docker compose up -d --wait)`, 서비스 폴더(2-4절에서 복사했다면 `~/my-energy-service`)에서 `npm run dev`. 3일차 것을 켜는 법까지는 [정리 가이드](../../guides/cleanup-guide.md) 1절 '다시 켤 때'에 있습니다.
- `docker compose down`만 하면 Floci가 따로 띄운 컨테이너(`floci-aws-ecr-registry`)가 남습니다. `cleanup.sh`는 그것까지 끕니다.
- 오늘 올린 AWS 예측 서버와 Vercel 사이트는 **지우지 않습니다**(팀 프로젝트와 1/15 발표에 씁니다).

## 문제 해결

| 증상 | 해결 |
|---|---|
| 화면에 "DB에 연결하지 못했습니다" | labs 폴더에서 `(cd day4 && docker compose ps)` 로 postgres 가 떠 있는지, `load_to_postgres.py` 를 돌렸는지 |
| "PREDICT_URL 이 설정되지 않았습니다" | `.env.local` 에 PREDICT_URL 넣고 `npm run dev` 다시 실행 |
| 예측 서버 오류 / 연결 실패 | Floci: `uv run python day4/lambda/check_aws.py` (대개 Floci 를 껐다 켜서 함수가 사라진 것 → `bash day4/lambda/deploy_floci.sh` 다시). AWS: `TARGET=aws uv run python day4/lambda/check_aws.py` |
| 어디가 안 되는지 모르겠음 | 서비스는 `npm run check` 또는 `/check`, 예측 서버는 `check_aws.py`. **처음 나온 ❌부터** 고치기 |
| `deploy_aws.sh` 가 "내 이름이 없습니다" | `STUDENT=s07 bash day4/lambda/deploy_aws.sh` (강사가 정해 준 이름) |
| 챗봇 "API_KEY 가 없습니다" | `.env.local` 에 키 넣기, 또는 `LLM_PROVIDER=ollama` (로컬만) |
| `docker compose up -d`에서 `port is already allocated` | 3일차 것이 켜져 있습니다. labs 폴더에서 `(cd day3 && docker compose down)` 후 다시. 그래도 `5432`가 겹치면 내 노트북에 설치된 Postgres를 끄기(macOS `brew services stop postgresql`) |
| `git pull`이 `Your local changes ... would be overwritten`으로 멈춤 | 내가 고친 파일과 새 자료가 겹쳤습니다. `git stash` → `git pull` → `git stash pop` 순서로. 마지막에 `CONFLICT`가 나오면 강사에게 |
| 배포한 사이트의 첫 예측이 몇 초 걸림 | 한동안 안 부른 Lambda가 다시 켜지는 중입니다(콜드 스타트). 한 번 더 누르면 빠릅니다 |
| `git push`에서 아이디·비밀번호를 물음 | `gh auth login`을 먼저 하고 다시 (GitHub 비밀번호로는 push가 안 됩니다) |
| 예측 아래 "모델: image" | Lambda가 S3에서 모델을 못 받아 이미지 안의 모델을 쓰는 중(예측은 됨). Floci는 `bash day4/lambda/deploy_floci.sh`, AWS는 `TARGET=aws uv run python day4/lambda/check_aws.py`의 4·5번 확인 후 `bash day4/lambda/deploy_aws.sh` |
| 다시 배포했는데 예전 코드로 돎 | 배포 스크립트가 매번 새 이미지 태그를 쓰는지 확인 (`... :20261212-...`) |
| `docker push` 실패 (HTTPS 오류) | Floci 를 이 폴더의 docker-compose 로 띄웠는지 확인 (`FLOCI_SERVICES_ECR_URI_STYLE=path` 필요) |

