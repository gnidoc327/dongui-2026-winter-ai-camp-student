# 4일차: 3계층 서비스 만들고 배포하기

React나 FastAPI를 배우는 시간이 아닙니다. **이미 돌아가는 서비스 템플릿**을 먼저 인터넷에 올리고, 여기에 데이터, 예측 모델, LLM을 차례로 붙입니다. 마지막에는 Kiro에게 시켜 내 주제로 바꿉니다.

오늘은 노트북(`.ipynb`) 대신 **이 문서를 옆에 열어 두고** 따라갑니다. 교시마다 슬라이드로 먼저 설명을 듣고, 아래 표의 절을 한 뒤 슬라이드로 돌아옵니다. 4교시부터 Kiro로 다른 폴더를 여니, 이 문서는 [브라우저(GitHub)](https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student/blob/main/labs/day4/README.md)에 따로 열어 두면 편합니다.

| 교시 | 하는 일 | 이 문서 |
|---|---|---|
| 수업 전 | 가입과 내려받기 | [수업 전에 집에서 한 번](#수업-전에-집에서-한-번) |
| 1교시 | 서비스 구조와 Kiro Specs | [서비스 구조](#서비스-구조-3계층), [요구사항 한 줄](#1교시-끝에-할-일-요구사항-한-줄) |
| 2교시 | 첫 배포 | 1절 |
| 3교시 | 데이터 연결 | 2절 |
| 4교시 | 모델 연결 | 3절 |
| 5교시 | LLM 기능과 키 관리 | 4절 |
| 6교시 | 개인 미니 프로젝트 | 5절 |
| 수업 뒤 | 끄기 | 6절 |

## 오늘 나오는 말 (한 줄 설명)

| 말 | 뜻 |
|---|---|
| git / GitHub | 파일의 바뀐 기록을 남기는 도구 / 그 기록을 인터넷에 올려 두는 곳. Vercel이 여기서 코드를 가져갑니다 |
| 저장소 / 커밋 / push | 파일과 바뀐 기록을 함께 담은 폴더 / 기록 하나를 남기는 것(작업 일지에 한 줄 적기) / 내 노트북의 기록을 GitHub로 보내는 것 |
| 템플릿 | 미리 만들어 둔 완성품 틀. 복사해서 필요한 곳만 바꿉니다 |
| 배포 | 내 노트북에서 돌던 것을 인터넷 주소로 누구나 열 수 있게 올리는 것 |
| API | 프로그램끼리 주고받는 창구. 정해진 주소(`/api/usage`)로 요청하면 정해진 모양의 데이터를 돌려줍니다. 'API 키'는 Gemini처럼 남이 만든 API를 쓸 때 내는 출입증입니다(우리 서비스의 API에는 키가 없습니다) |
| DB (PostgreSQL) | 표 모양 데이터를 넣어 두고 필요한 줄만 골라 꺼내 주는 프로그램. PostgreSQL은 그 프로그램의 이름입니다(노트북 3-2에서 벡터를 넣어 둔 것과 같은 프로그램) |
| Vercel | 화면과 API를 인터넷에 올려 주는 서비스. GitHub에 올린 코드를 가져가 자동으로 배포합니다 |
| Next.js / npm | 화면과 API를 한 묶음으로 만드는 도구 / 그 도구와 부품(패키지)을 설치하고 실행하는 명령(Python의 `uv`와 같은 자리). 이 템플릿의 코드는 웹 화면에 많이 쓰는 언어인 TypeScript로 적혀 있습니다 |
| `localhost` | '지금 이 컴퓨터 자신'을 가리키는 주소. `http://localhost:3000`은 내 노트북에서만 열립니다. 인터넷에 있는 서버에서는 내 노트북이 보이지 않습니다. 주소 끝의 `:3000`은 포트입니다. 한 컴퓨터 안에서 프로그램마다 따로 쓰는 문 번호입니다(화면 3000, DB 5432, 가짜 AWS 4566). 두 프로그램이 같은 번호를 함께 쓸 수는 없습니다(Docker에서는 `port is already allocated` 오류가 납니다) |
| 서버 | 요청을 받으면 답을 돌려주는 프로그램, 또는 그 프로그램이 켜져 있는 컴퓨터. '예측 서버'는 값을 보내면 예측 kW를 돌려주는 프로그램입니다. '키는 서버에만 둔다'는 사용자의 브라우저로 보내지 않는다는 뜻입니다 |
| 서버리스 | 서버 컴퓨터를 직접 켜 두지 않고, 요청이 올 때만 잠깐 실행되고 쓴 만큼만 내는 방식. 손님이 올 때만 불이 켜지는 가게와 같습니다. 요청이 드문드문 오는 작은 서비스는 하루 종일 켜 둔 서버 값을 내지 않아도 되어 많이 씁니다. 대신 한동안 안 부르면 첫 요청은 몇 초 걸립니다(콜드 스타트). 고장이 아닙니다 |
| 환경변수 | 코드 밖에 두는 설정 값(키, 주소). 로컬은 `.env.local`, 배포는 Vercel 화면에 넣습니다. 밖에 두는 이유는 둘입니다. ① 같은 코드가 내 노트북에서는 내 노트북의 DB 주소를, 배포한 곳에서는 인터넷에 있는 DB(Neon) 주소를 쓰도록 값만 갈아 끼우려고 ② 코드는 GitHub에 올라가지만 키는 올라가면 안 되어서 |
| fetch | 화면이 API 주소로 데이터를 달라고 요청하는 것 |
| Docker 이미지 / 컨테이너 | 프로그램과 그것이 도는 데 필요한 것을 통째로 담은 상자(그림이 아닙니다) / 그 상자를 켠 것. 이미지는 어디서나 똑같이 돕니다(CPU 종류만 맞추면 됩니다: 애플 칩은 arm64, 인텔·AMD는 x86) |
| 볼륨 | 컨테이너를 꺼도 데이터가 남도록 따로 두는 저장 공간. DB에 넣은 데이터가 여기에 있습니다 |
| ECR / Lambda / 함수 / 함수 URL | AWS의 이미지 보관소 / 요청이 오면 이미지를 실행하는 서버리스 서비스 / Lambda에 올린 프로그램 하나 / 그 함수를 부르는 주소. 오늘은 넷 다 가짜 AWS 안에서 씁니다. 그래서 함수 URL도 내 노트북에서만 통하는 `http://localhost:4566/…` 꼴입니다 |
| S3 / 버킷 / 역할 | AWS의 파일 저장소 / 그 안에서 파일을 담는 가장 큰 통 / "이 함수는 이 버킷을 읽어도 된다" 같은 허가 묶음(3계층에서 말하는 '역할'과는 다른 말입니다) |
| 에뮬레이터 (Floci) | 진짜 AWS 대신 내 노트북에서 AWS처럼 대답해 주는 프로그램(그래서 이 문서에서는 '가짜 AWS'라고 부릅니다). 노트북 3-2에서 S3 흉내로 쓴 그 프로그램입니다. 오늘은 S3에 더해 이미지 보관소(ECR)와 Lambda도 흉내 냅니다. AWS 계정도 로그인도 필요 없습니다 |
| Redeploy | 환경변수를 바꾼 뒤 Vercel에서 다시 배포하는 버튼 |
| HTTP 200 · 400 · 401·403 · 404 · 429 · 500번대 | 요청에 돌아오는 상태 숫자. 정상 / 보낸 내용이 잘못됨 / 허가가 없음 / 그런 주소가 없음 / 요청이 너무 많음 / 서버 쪽에서 실패함 |

더 보기: [API란 무엇인가요(AWS)](https://aws.amazon.com/ko/what-is/api/) · [Docker란 무엇입니까(AWS)](https://aws.amazon.com/ko/docker/) · [저장소와 커밋을 처음 해 보는 연습(GitHub 문서)](https://docs.github.com/ko/get-started/using-github/hello-world)

**번호 읽는 법**: 번호가 네 가지 나옵니다. ① 이 문서의 `1` ~ `6`, `1-1` ~ `4-6`은 **이 문서의 절 번호**이고 "2-2절"처럼 적었습니다. ② 앞 날의 노트북은 "노트북 2-4"처럼 적었습니다. ③ 서비스 검사(`/check` 화면, `npm run check`)에 나오는 `1-1` ~ `5-1`은 **검사 번호**이고 "검사 3-2"처럼 적었습니다. ④ 예측 서버 검사(`check_aws.py`)는 `1` ~ `9`번으로 따로 셉니다. 거기의 `6-1 모델 출처`와 ③의 `3-2 모델 출처`는 같은 것(모델을 S3에서 읽었는지)을 봅니다.

**검사 표시 읽는 법**: 검사 결과에는 표시가 네 가지 나옵니다. ✅는 통과, ❌는 고칠 것(바로 아래에 '고치는 법'이 나옵니다), ⚠️는 되긴 하지만 확인할 것, ⏭️는 건너뛴 것입니다(앞 검사가 안 됐거나 지금은 하지 않는 검사). ⏭️는 실패가 아닙니다. 예를 들어 3-1절의 예측 서버 검사에서는 `5 역할 권한`이 늘 ⏭️로 나옵니다(가짜 AWS는 권한 검사를 하지 않습니다). 배포한 사이트를 검사하면 예측에 걸린 네 줄(검사 1-2, 3-1, 3-2, 4-1)이 ⏭️로 나옵니다(예측 서버는 내 노트북에서만 돕니다. 3-4절). ❌가 여러 개면 맨 위 것부터 고칩니다. 뒤의 ❌는 앞의 것 때문인 경우가 많습니다.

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
       예측 모델   ── Docker 이미지 → Lambda (가짜 AWS. 내 노트북에서만)
       모델 파일   ── S3 (가짜 AWS). Lambda가 켜질 때 S3에서 받아 씀
```

**왜 나눠서 만들까요?**

- 따로 바꿀 수 있습니다. 화면을 고쳐도 모델은 그대로이고, 모델을 다시 학습해도 화면은 그대로입니다(3-3절에서 모델만 바꿔 봅니다).
- 예측 모델은 노트북 2-4에서 Python(scikit-learn)으로 만들었고, 화면·API는 TypeScript(Next.js)입니다. 그래서 모델은 Python이 도는 곳(Lambda)에 따로 두고, API가 주소(`PREDICT_URL`)로 부릅니다.
- 키와 DB 주소는 API 계층에만 둡니다. 브라우저(화면 계층)에는 보내지 않습니다.

식당으로 치면 화면은 홀, API는 주문을 받아 전하는 직원, 데이터·모델은 주방입니다. 손님은 주방에 직접 들어가지 않습니다. 회사의 웹 서비스도 오래전부터 이 모양을 많이 씁니다. 더 보기: [3계층 아키텍처란(IBM)](https://www.ibm.com/kr-ko/think/topics/three-tier-architecture)

**"예측하기"를 누르면 세 계층을 차례로 거칩니다.** ① 화면이 `/api/predict`를 부릅니다. ② API가 DB에서 예측에 넣을 값(어제·지난주 같은 시각의 전력, 직전 24시간 평균)을 꺼냅니다. ③ 그 값을 예측 서버(Lambda)에 보내고, 돌아온 예측 kW를 실제 값과 함께 화면에 보여 줍니다. 뒤에 나오는 검사 4-1(전체)이 이 길을 그대로 따라가 봅니다.

**무엇을 올리나**: 예측 모델은 노트북 2-4의 트리 모델에서 공휴일 피처만 뺀 것입니다(1시간 앞 예측). 그래서 4월 오차(MAE)가 노트북 2-4의 5.40kW가 아니라 5.60kW입니다. 4월 공장 전체 평균이 약 70kW이니 8%쯤 어긋나는 셈입니다. DB에는 노트북 2-1에서 본 1시간 단위 데이터 46,813행(설비 13대 × 약 3,600시간)을 넣습니다. 챗봇은 노트북 2-6처럼 집계한 숫자만 LLM에 줍니다.

| 계층 | 로컬(내 노트북) | 배포(인터넷) | 무료 여부 |
|---|---|---|---|
| 화면·API | `npm run dev` | Vercel (GitHub 연결) | Hobby 플랜 무료(개인·비상업) |
| DB | docker compose 의 PostgreSQL | Vercel 에서 만드는 DB (Neon 제공, 따로 가입 없음) | 무료 플랜 |
| 예측 모델 | 가짜 AWS (Floci) | 올리지 않음. 배포한 사이트의 예측 칸에는 안내가 나옴 (3-4절) | 무료 (내 노트북 안) |
| LLM | Ollama 또는 Gemini·Upstage | Gemini·Upstage | Gemini는 무료 등급, Upstage는 크레딧이 있을 때만 |

### 1교시 끝에 할 일: 요구사항 한 줄

[5절](#5-개인-미니-프로젝트-6교시)의 표에서 바꾸고 싶은 것 하나를 골라 한 줄로 적어 둡니다. 메모장이나 종이면 됩니다. `WHEN`(언제) … `THE SYSTEM SHALL`(시스템은 ~해야 한다) … 이 틀입니다.

예: `WHEN 사용자가 설비를 고르면 THE SYSTEM SHALL 그 설비의 시간별 전력 그래프를 보여 준다`

6교시에 이 문장으로 Kiro Specs(만들기 전에 적는 요구사항·설계·작업 목록)를 시작합니다.

### 같은 역할, 다른 선택지

오늘 실습에는 쓰지 않는 참고 표입니다. 이름을 외울 필요는 없습니다. 회사에서 이런 이름을 들으면 어느 칸의 일인지 찾아볼 때 씁니다.

| 역할 | 이 템플릿 | 오픈소스로 직접 | AWS에서 |
|---|---|---|---|
| 화면·API 호스팅 | Vercel | Next.js를 Docker로 직접 실행 | Amplify Hosting, Lambda + API Gateway |
| DB (PostgreSQL) | Vercel DB (Neon 제공) | PostgreSQL 직접 설치, Neon·Supabase (오픈소스) | RDS for PostgreSQL, Aurora Serverless v2 |
| 예측 모델 서버 | 가짜 AWS의 Lambda (Docker 이미지) | Docker 컨테이너 직접 실행 | Lambda, ECS·Fargate |
| 파일 저장 (모델 파일) | 가짜 AWS의 S3 | MinIO 같은 S3 호환 저장소 (연습은 Floci) | S3 |

Neon은 쓰지 않을 때 자동으로 멈추고 요청이 오면 켜지는 **서버리스 PostgreSQL**입니다(오픈소스). Vercel 화면에서 만들면 Vercel 계정만으로 쓸 수 있습니다. AWS에서 가장 비슷한 것은 Aurora Serverless v2입니다.

## 수업 전에 집에서 한 번

연휴에 집에서 해 둡니다(30분쯤). 가입할 때 메일 확인을 기다리는 시간이 있고, 이미지와 패키지를 내려받는 데 오래 걸리기 때문입니다. 미리 해 두면 수업 때는 몇 초면 됩니다.

**① 계정 준비**

GitHub(https://github.com)에 가입하고, 터미널에서 로그인합니다.

```bash
brew install gh          # GitHub 명령 도구 (macOS·WSL 모두 Homebrew로)
gh auth login            # GitHub.com → Login with a web browser → HTTPS → Set up gh as ... → 화면의 코드를 브라우저에 입력
```

![gh auth login이 묻는 것](img/local-10-gh-login.jpg)

▲ **네모 1**: 위에서부터 **GitHub.com**, **Login with a web browser**, **HTTPS**를 고릅니다(화살표 키로 옮기고 Enter). gh 버전에 따라 묻는 순서가 다를 수 있습니다. **네모 2**: **Set up gh as your Git credential helper (recommended)** 를 고릅니다. `git push`를 할 때 gh의 로그인을 쓰게 하는 설정입니다. **네모 3**: 괄호 안이 1회용 코드입니다(그림에서는 `XXXX-XXXX`로 바꿨습니다). Enter를 누르면 브라우저가 열립니다. 안 열리면 https://github.com/login/device 를 직접 엽니다.

![브라우저에서 계정을 확인하는 화면](img/github-03-device-account.jpg)

▲ **빨간 네모**: 브라우저에 이미 로그인돼 있으면 이 화면이 먼저 나옵니다. 내 아이디가 맞으면 **Continue**를 누릅니다.

![코드를 넣는 화면](img/github-04-device-code.jpg)

▲ **네모 1**: 터미널에 나온 여덟 글자 코드를 넣습니다. **네모 2**: **Continue**를 누릅니다. 남이 보내 준 코드는 넣지 않습니다.

먼저 git에 내 이름과 메일이 등록되어 있는지 봅니다. 등록이 없으면 1-1절의 `git commit`이 `Author identity unknown`이라는 말과 함께 멈춥니다.

```bash
git config --global user.email                         # 메일이 나오면 등록된 것. 아무것도 안 나오면 아래 두 줄을 실행
git config --global user.name  "내 이름"
git config --global user.email "GitHub에 가입한 메일"
```

메일은 **GitHub에 가입한 메일과 같아야** 합니다. 다르게 나왔다면 셋째 줄로 다시 넣어 바꿉니다. Vercel 무료 플랜은 비공개 저장소에서 계정 주인이 만든 커밋(git에 남기는 바뀐 기록 하나)만 배포하고, 누가 만든 커밋인지는 이 메일로 가립니다. 메일이 다르면 `git push`는 되는데 Vercel이 배포하지 않습니다.

Vercel은 https://vercel.com 에서 **GitHub 계정으로** 가입합니다(Hobby, 무료).

**② 내려받는 것이 많은 명령을 한 번 돌리기**

1일차 세팅(Docker Desktop, Node.js, uv, AWS CLI)이 끝나 있어야 합니다. 건너뛰었다면 [세팅 가이드](../../guides/setup-guide.md) 5단계로 먼저 설치합니다. **Docker Desktop을 먼저 켜고**, 아래를 위에서부터 그대로 실행합니다. 처음에는 1GB 안팎을 내려받습니다(Lambda 기본 이미지, Python 패키지, `npm install`). 명령마다 무엇을 하는지는 3절에서 다시 봅니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
git pull                                    # 바뀐 자료 받기 (오류가 나면 맨 아래 '문제 해결')
(cd day3 && docker compose down)            # 3일차 것을 끄기 (Floci 포트 4566이 겹침)
(cd day4 && docker compose up -d --wait)    # PostgreSQL + Floci 실행 (준비될 때까지 기다림)
uv run python day4/db/load_to_postgres.py   # DB에 넣기 → 완료: 46,813행
bash day4/lambda/deploy_floci.sh            # 예측 서버를 가짜 AWS에 올리기 (처음 2~3분)
uv run python day4/lambda/check_aws.py      # 예측 서버 검사 → "예측 서버 검사 통과"
(cd day4/service && npm install)            # 화면·API에 쓰는 패키지 받기
bash cleanup.sh                             # 끄기
```

줄 앞뒤의 괄호 `( )`는 그 폴더에 잠깐 들어가 실행하고 원래 폴더로 돌아온다는 표시입니다. `&&`는 앞의 명령이 잘 끝났을 때만 뒤의 것을 이어서 합니다. 괄호까지 그대로 복사합니다.

`예측 서버 검사 통과`가 나왔고 `npm install`이 오류 없이 끝났으면 된 것입니다. 끝에 나오는 `PREDICT_URL=` 줄은 지금 쓰지 않습니다. `~/my-energy-service` 폴더는 수업 때 만드니 미리 만들지 않습니다. 화면은 아직 띄우지 않습니다. 끄면 가짜 AWS에 올린 것은 사라지지만, 내려받은 이미지와 DB에 넣은 데이터는 남습니다. 안 되는 단계가 있으면 화면 캡처와 함께 슬랙에 올려 주세요.

## 1. 첫 배포 (2교시)

템플릿을 내 저장소로 만들고, 고치지 않은 그대로 인터넷에 올립니다. 빈 화면이라도 먼저 올려 두면, 그다음부터는 하나 붙일 때마다 내 주소에서 바로 확인할 수 있습니다.

이 교시가 끝나면 내 주소로 화면이 열립니다. 아직 DB가 없어서 **그래프 자리에 "DB에 연결하지 못했습니다"가 나오고 검사에 ❌가 있는 것이 정상**입니다.

### 1-1. GitHub에 올리기

`service` 폴더를 **내 프로젝트 폴더로 복사해** 나만의 비공개 저장소로 올립니다. 오늘 하루 종일 이 폴더(`~/my-energy-service`)에서 일합니다.

먼저 두 가지를 확인합니다. 하나라도 안 되어 있으면 [수업 전에 집에서 한 번](#수업-전에-집에서-한-번)의 ①을 지금 합니다.

```bash
gh auth status                    # Logged in to github.com 이 나오면 로그인된 것
git config --global user.email    # GitHub에 가입한 메일이 나오면 된 것
```

이제 복사해서 올립니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student && git pull    # 바뀐 자료 받기
cp -r ~/dongui-2026-winter-ai-camp-student/labs/day4/service ~/my-energy-service
cd ~/my-energy-service
git init && git add . && git commit -m "첫 배포"
gh repo create my-energy-service --private --source=. --push
```

- 뒤의 두 줄이 하는 일: `git init`은 이 폴더를 저장소로 만들고, `git add .`은 올릴 파일을 고르고, `git commit`은 기록 하나를 남깁니다. `gh repo create`는 GitHub에 비공개(`--private`) 저장소를 만들고 그 기록을 보냅니다(`--push`).
- 집에서 `npm install`을 해 두었다면 받은 패키지(`node_modules`)까지 함께 복사됩니다. 그래서 4교시에 다시 받지 않습니다.
- `~/my-energy-service` 폴더가 이미 있으면 `cp`를 또 하지 않습니다. 그 안에 `service` 폴더가 하나 더 생깁니다.
- `.env.local`, `node_modules`는 올라가지 않습니다(`.gitignore`). **키가 GitHub에 올라가면 바로 폐기(발급한 곳에서 그 키를 삭제)하고 새로 발급**하세요. 삭제하는 곳은 [정리 가이드](../../guides/cleanup-guide.md) 2절 ②에 있습니다.
- Kiro에게 "이 폴더를 GitHub 비공개 저장소로 올려 줘"라고 시켜도 됩니다(`gh auth login`은 먼저 해 둡니다).

### 1-2. Vercel로 가져와 배포하기

아래 화면은 강사가 실제로 배포하며 찍은 것입니다(계정 이름 등은 가림). 버튼 위치는 Vercel이 화면을 바꾸면 조금 달라질 수 있습니다. 강사의 노트북에서 따로 띄워 찍은 그림에는 그렇다고 적어 두었습니다.

**① 가져오기(Import)**: https://vercel.com 에 GitHub 계정으로 로그인 → 오른쪽 위 **Create New → Project** → 1-1절에서 만든 저장소 옆 **Import**.

![Vercel에서 새 프로젝트 만들기](img/vercel-19-create-new.jpg)

▲ **네모 1**: 오른쪽 위의 **Create New**를 누릅니다. **네모 2**: 메뉴에서 **Project**를 누릅니다.

![Vercel 저장소 가져오기](img/vercel-01-import.jpg)

▲ **빨간 네모**: 내 저장소 줄 오른쪽의 **Import**를 누릅니다.

- 목록에 내 저장소가 없으면 아래 **Adjust GitHub App Permissions** → GitHub 화면에서 **Only select repositories**에 내 저장소를 추가하고 **Save**.

  ![Vercel이 볼 수 있는 저장소를 고르는 GitHub 화면](img/github-05-vercel-repos.jpg)

  ▲ **네모 1**: **Only select repositories**를 고릅니다. **네모 2**: **Select repositories**를 눌러 내 저장소를 고릅니다. **네모 3**: **Save**를 누릅니다. 바꾼 것이 없으면 Save가 흐리게 보입니다.

**② 설정 확인 후 Deploy**: Framework(Application Preset)는 **Next.js**로 자동 인식됩니다. Root Directory(코드가 든 폴더)는 그대로(`./`), 환경변수는 비운 채 **Deploy**.

![프로젝트 설정](img/vercel-02-configure.jpg)

▲ **네모 1**: **Root Directory**는 `./` 그대로 둡니다. **네모 2**: **Application Preset**이 **Next.js**인지 봅니다. **네모 3**: **Environment Variables**는 접힌 채 그대로 둡니다. **네모 4**: **Deploy**를 누릅니다. (그림의 Project Name 끝에 붙은 `-htxy`는 강사가 같은 이름의 프로젝트를 이미 만들어 두어서 붙은 글자입니다)

- 처음이면 **이메일 본인 확인**(6자리 코드)이나 **2FA(2단계 로그인) 안내** 창이 뜰 수 있습니다. 코드는 가입 메일에서 확인하고, 2FA 안내는 나중에 해도 됩니다(Remind Me).
- 본인 확인을 마쳤는데 배포가 시작되지 않고 프로젝트 화면에 **No Production Deployment**가 나오면, 빈 커밋을 하나 올립니다. push하면 Vercel이 알아서 배포합니다.

  ```bash
  cd ~/my-energy-service
  git commit --allow-empty -m "배포 다시 시키기" && git push
  ```

- 30초~1분이면 **Deployed to Production**(남들이 보는 실제 사이트로 올라갔다는 뜻). 아직 DB가 없어 미리보기에 "DB에 연결하지 못했습니다"가 보이는 게 정상입니다. 미리보기 그림의 한글이 네모로 깨지는 건 Vercel 미리보기 문제이고 실제 사이트는 정상입니다.

![첫 배포 완료](img/vercel-03-deployed.jpg)

▲ **네모 1**: **Deployed to Production**이 나오면 첫 배포가 끝난 것입니다. **네모 2**: **Continue to Project**를 누릅니다.

### 1-3. 내 주소 확인과 첫 검사

**내 주소부터 확인합니다.** Vercel 프로젝트 화면 왼쪽의 **Domains**에 나온 주소(`….vercel.app`으로 끝남)를 복사합니다. 복사 단추가 없으니 마우스로 끌어 고른 뒤 복사합니다.
수강생 모두가 프로젝트 이름을 `my-energy-service`로 만들었는데, `my-energy-service.vercel.app`이라는 주소는 한 사람만 가질 수 있습니다. 그래서 이 주소를 그대로 치면 **다른 사람의 사이트**가 열립니다. 내 주소에는 대개 이름 뒤에 다른 글자가 더 붙어 있습니다.

![Domains에서 내 주소 보기](img/vercel-21-domains.jpg)

▲ **네모 1**: 왼쪽 메뉴에서 **Domains**를 누릅니다. **네모 2**: 이것이 내 사이트 주소입니다.

복사한 주소를 브라우저로 엽니다.

![첫 배포 바로 뒤의 사이트](img/vercel-17-first-site.jpg)

▲ **네모 1**: 아직 DB가 없어 "DB에 연결하지 못했습니다"가 나옵니다. 지금은 이것이 정상입니다. **네모 2**: **배포 검사**를 누르면 검사 화면(`/check`)이 열립니다. (같은 코드를 강사의 노트북에서 배포한 환경처럼 띄워 찍은 화면입니다. 시간은 다르게 나올 수 있습니다)

**배포 검사**는 설정, 데이터, 모델, LLM을 차례로 보고 어디가 안 되는지 알려 줍니다. 주소 뒤에 `/check`를 붙여도 같은 화면이 열립니다.

![첫 배포 바로 뒤의 검사 화면](img/vercel-18-first-check.jpg)

▲ **네모 1**: 배포한 사이트의 검사 화면에는 **Vercel**이라고 나옵니다. 첫 배포 뒤에는 ✅ 0, ❌ 3, ⏭️ 6입니다. **네모 2**: 처음 고칠 것은 **1-1 DATABASE_URL**입니다. (같은 코드를 강사의 노트북에서 배포한 환경처럼 띄워 찍은 화면입니다. 시간은 다르게 나올 수 있습니다)

❌ 세 개는 아직 붙이지 않은 것입니다. 1-1과 2-1은 3교시(DB), 1-3은 5교시(LLM 키)에 없어집니다. 예측에 걸린 네 줄(1-2, 3-1, 3-2, 4-1)은 끝까지 ⏭️입니다. 예측 서버는 내 노트북에서만 돌기 때문입니다(까닭은 3-4절). 2-2와 5-1의 ⏭️는 앞 단계가 아직이거나 시키지 않아서 건너뛴 것입니다.

## 2. 데이터 연결 (3교시)

지금 사이트에는 데이터가 없습니다. `localhost`는 '지금 이 컴퓨터 자신'을 가리키는 주소라서, 인터넷에 있는 Vercel에서는 내 노트북의 DB가 보이지 않습니다. 그래서 인터넷 쪽에 DB(Neon)를 만들고, 2일차에 1시간 단위로 묶은 집계 데이터를 넣어 화면에 보여 줍니다.

순서는 **DB 만들기 → 데이터 넣기 → Redeploy → 검사**입니다.

### 2-1. DB 만들고 프로젝트에 연결하기

Vercel 프로젝트 화면에서 왼쪽 **Storage** → **Create Database** → **Neon** → Continue. 옆의 **Connect Database**는 다른 단추입니다.

![Storage에서 새로 만들기](img/vercel-22-create-storage.jpg)

▲ **네모 1**: 왼쪽 메뉴에서 **Storage**를 누릅니다. **네모 2**: **Create Database**를 누릅니다. (목록의 `energy-db`는 강사가 전에 만들어 둔 것이라 내 화면에는 없습니다)

![Storage에서 Neon 고르기](img/vercel-04-storage-neon.jpg)

▲ **네모 1**: 왼쪽 메뉴에서 **Storage**를 누릅니다. **네모 2**: **Browse Storage** 창에서 **Neon**을 고릅니다. **네모 3**: **Continue**를 누릅니다.

- 약관 **Accept and Create** → 지역(Region)은 **Washington, D.C.(기본값) 그대로**(Vercel 서버가 있는 곳이라 가장 빠름) → **Managed Better Auth는 처음에 켜져 있으니 눌러서 끔**(사이트에 회원 로그인을 붙이는 기능. 오늘은 쓰지 않음) → **Free** 플랜 → Continue → **Resource Name**에 `energy-db` → **Create**.

![Neon 설정과 무료 플랜](img/vercel-05-neon-plan.jpg)

▲ **네모 1**: **Region (required)** 칸은 **Washington, D.C., USA (East)** 그대로 둡니다. **네모 2**: **Managed Better Auth**는 처음에 켜져 있습니다. 눌러서 그림처럼 끕니다. **네모 3**: **Free**를 고릅니다.

![DB 이름 넣고 만들기](img/vercel-23-neon-name.jpg)

▲ **네모 1**: **Resource Name**에 저절로 붙은 이름을 지우고 `energy-db`를 적습니다. **네모 2**: **Create**를 누릅니다.

- 다 만들면 **Connect a Project** 창이 나옵니다. Project가 내 프로젝트인지 보고, **Connection Name은 비운 채** **Connect**. (이름을 넣으면 변수 이름 앞에 붙어서 `DATABASE_URL`을 못 찾습니다)

![프로젝트에 연결](img/vercel-06-neon-connect.jpg)

▲ **네모 1**: **Project**가 내 프로젝트인지 봅니다. **네모 2**: **Connection Name** 칸은 비워 둡니다(흐리게 보이는 `STORAGE`는 예시 글자입니다). **네모 3**: **Connect**를 누릅니다. 나머지(Environments, 켜져 있는 Sensitive)는 그대로 둡니다. (그림의 프로젝트 이름은 강사가 시험한 것입니다)

### 2-2. Neon에 데이터 넣기

연결되면 DB 화면이 나옵니다. **.env.local** 탭에서 **Show secret**을 누르고 `DATABASE_URL=` 뒤의 값(`postgresql://`로 시작)을 복사합니다. **Show secret**을 누를 때 본인 확인 창이 다시 뜰 수 있습니다. 비밀번호가 든 값이라 한 번 더 묻는 것이니, 확인하고 이어 갑니다.

![DB 화면의 연결 주소](img/vercel-07-neon-env.jpg)

▲ **네모 1**: **.env.local** 탭을 고릅니다. **네모 2**: **Show secret**을 누르면 별표(`*`)로 가려진 값이 보입니다. **네모 3**: `DATABASE_URL=` 뒤의 값을 복사합니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
uv run python day4/db/load_to_postgres.py --ask    # 복사한 주소를 붙여 넣고 Enter (화면에 안 보임)
```

`완료: 46,813행`이 나오면 성공입니다. 주소는 비밀번호가 들어 있으니 채팅·슬랙에 붙여 넣지 않습니다.

`load_to_postgres.py`는 내 노트북의 집계 파일을 DB로 옮기는 프로그램입니다. `--ask`를 붙이면 넣을 DB의 주소를 물어봅니다.

### 2-3. 다시 배포하기 (Redeploy)

Neon을 연결하면 `DATABASE_URL`이라는 환경변수가 프로젝트에 저절로 들어갑니다. 직접 넣을 것은 없습니다. 그런데 이미 배포된 사이트는 이 값을 모릅니다. 환경변수는 **다시 배포해야** 적용됩니다.

**Deployments** → 맨 위 배포의 **⋯** → **Redeploy** → 창에서 **Redeploy**.

![Redeploy 메뉴](img/vercel-11-redeploy-menu.jpg)

▲ **네모 1**: 왼쪽 메뉴에서 **Deployments**를 누릅니다. **네모 2**: 맨 위 배포 줄 오른쪽 끝의 **⋯**를 누릅니다. **네모 3**: 메뉴에서 **Redeploy**를 누릅니다. 오른쪽 아래의 파란 알림은 변수를 넣은 바로 뒤에만 뜹니다. 지금은 없는 것이 정상입니다.

![Redeploy 창. 아래쪽 Assigned domains에 나온 주소가 내 사이트 주소](img/vercel-12-redeploy.jpg)

▲ **네모 1**: **Assigned domains** 아래의 주소가 내 사이트 주소입니다. **네모 2**: **Redeploy**를 누릅니다.

### 2-4. 그래프가 나오는지 보고 검사하기

배포가 끝나면 내 주소를 새로 고칩니다. 그래프와 설비별 표가 나오면 데이터가 연결된 것입니다. 처음 열리는 주(4/7 ~ 4/13)의 총 사용량은 11,926 kWh입니다.

역률 칸의 주황색 기준 80%는 이 화면에서 정한 선입니다(`components/UsagePanel.tsx`). 요금 할증을 따질 때 쓰는 90%(노트북 2-2)로 하면, 처음 열리는 주(4/7 ~ 4/13)에는 13대 중 12대가 주황색이 되어 눈에 띄게 낮은 설비를 가려낼 수 없습니다. 80%로는 4대가 남습니다.

이어서 검사합니다. 내 주소 뒤에 `/check`를 붙여 열거나, 터미널에서 같은 검사를 합니다.

```bash
cd ~/my-energy-service
npm run check -- https://내-주소.vercel.app    # 내-주소 자리에 Domains에서 복사한 주소를 넣기
```

맨 위의 `[검사 대상]`이 `Vercel`이고 그 옆의 주소가 내 것인지 확인합니다. ❌가 나오면 처음 나온 것부터 고칩니다.

데이터를 연결한 뒤에는 이렇게 나옵니다. 설정 1-1과 데이터 2-1·2-2는 ✅, 예측에 걸린 네 줄은 ⏭️, LLM 설정만 ❌입니다.

```
[검사 대상] Vercel · https://내-주소.vercel.app

✅ 1-1 설정 · DATABASE_URL — 있음 (인터넷 DB)
⏭️  1-2 설정 · PREDICT_URL — 예측 서버는 내 노트북에서만 (Vercel 에는 넣지 않습니다)
❌ 1-3 설정 · LLM 설정 — gemini · GOOGLE_GENERATIVE_AI_API_KEY 없음
     → 고치는 법: GOOGLE_GENERATIVE_AI_API_KEY 를 Vercel 환경변수 에 넣기 (노트북의 GEMINI_API_KEY 와 이름이 다릅니다)
✅ 2-1 데이터 · DB 연결 — 91ms
✅ 2-2 데이터 · DB 데이터 — 측정값 46,813행 · 설비 13개 · 마지막 2025-04-30
⏭️  3-1 모델 · 예측 서버 호출 — 예측 서버는 내 노트북에서만
⏭️  3-2 모델 · 모델 출처 — 예측 서버는 내 노트북에서만
⏭️  4-1 전체 · DB → 예측 (2025-04-09 14시) — 예측 서버는 내 노트북에서만
⏭️  5-1 LLM · LLM 호출 — "LLM까지 검사"를 누르면 실제로 한 번 불러 봅니다

✅ 3  ⚠️  0  ❌ 1  ⏭️  5
처음 ❌ 난 1-3 LLM 설정 부터 고치세요.
```

마지막 줄이 "1-3 LLM 설정 부터 고치세요"라고 해도 지금은 이것이 정상입니다. 키는 5교시에 넣습니다.

![배포한 사이트의 검사 화면 (데이터 연결 뒤)](img/vercel-13-check.jpg)

▲ **네모 1**: 데이터를 연결한 뒤에는 ✅ 3, ❌ 1, ⏭️ 5입니다. **네모 2**: ❌가 **1-3 LLM 설정** 하나뿐이면 정상입니다. 키는 5교시에 넣습니다. (같은 코드를 강사의 노트북에서 배포한 환경처럼 띄워 찍은 화면입니다. 시간은 다르게 나올 수 있습니다)

다르게 나오면 이 표에서 찾습니다. 5교시에 LLM까지 검사할 때도 이 표를 봅니다.

| 검사 결과 (검사 번호) | 흔한 원인 | 고치는 법 |
|---|---|---|
| 1-2·3-1·3-2·4-1이 ⏭️ | 예측 서버는 내 노트북에만 있음 | **고칠 것이 없습니다.** ❌가 아니라 건너뜀입니다. 예측은 내 노트북의 `http://localhost:3000`에서 봅니다 |
| 1-1 `DATABASE_URL` 없음 / localhost | Neon을 프로젝트에 연결하지 않음, 연결한 뒤 Redeploy를 하지 않음, 또는 로컬 주소를 손으로 넣음 | Storage에서 Connect, 손으로 넣은 값은 지우고 Redeploy |
| 1-3 LLM 키 없음 / `ollama` | 3교시에는 정상. 5교시 뒤에도 나오면 키 이름이 다름(`GEMINI_API_KEY`가 아님) | `GOOGLE_GENERATIVE_AI_API_KEY`로 넣고 Redeploy |
| 2-2 DB 데이터 없음 | Neon에 아직 안 넣음 | 2-2절 (`load_to_postgres.py --ask`) |
| 5-1 LLM `API key not valid` | 키가 틀림 또는 폐기됨 | 새 키로 바꾸고 Redeploy |
| `npm run check`가 `401`/`403` | 미리보기 주소(`…-git-…vercel.app`)는 Vercel 로그인이 막음 | Production 주소(프로젝트 화면 왼쪽 **Domains**에 나온 주소)로 검사 |
| `npm run check`가 `404` | 주소가 다른 사람의 사이트이거나, `/check`가 없는 예전 코드가 배포됨 | 먼저 주소가 내 것인지(**Domains**). 맞다면 `git push` 했는지, Vercel 배포가 끝났는지 |

## 3. 모델 연결 (4교시)

이번에는 예측 모델입니다. 노트북 2-4의 트리 모델을 Docker 이미지로 묶어 예측 서버(Lambda)로 올리고, 화면의 "예측하기"가 그 서버를 부르게 합니다. 노트북에서 만든 모델을 옮기는 것이 아니라, `train.py`가 같은 방법으로 다시 학습해 파일(`model.joblib`)로 만듭니다.

이 교시는 **내 노트북 안에서** 합니다. 예측 서버는 가짜 AWS(Floci)에 올립니다. 가짜 AWS는 내 노트북 안에서 AWS처럼 대답하는 프로그램이라 돈이 들지 않고, AWS 계정도 로그인도 필요 없습니다. 명령의 모양은 진짜 AWS와 같습니다.

| 꼭 하는 것 | 시간이 남으면 |
|---|---|
| 3-1 예측 서버 올리기 → 3-2 화면에서 예측 확인 → 3-3 모델 한 번 바꾸기(첫째 명령) → 3-4 배포한 사이트에서는 왜 안 되나 → 3-5 Kiro Powers(MCP)로 AWS 다루기 | 3-3 원래 모델로 되돌리기(둘째 명령), 3-5의 `aws` 명령을 손으로 해 보기 |

집에서 미리 돌리지 않았다면 3-1절의 `deploy_floci.sh`에서 처음 2 ~ 3분을 기다립니다. 걸어 두고 강사의 설명을 듣습니다.

### 3-1. 예측 서버 올리기 (Docker 이미지 → Lambda)

**Docker Desktop을 먼저 켜고**, 실습 폴더에서 위에서부터 실행합니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
(cd day3 && docker compose down)            # 3일차 것을 끄기 (Floci 포트 4566이 겹침)
(cd day4 && docker compose up -d --wait)    # PostgreSQL + Floci 실행 (준비될 때까지 기다림)
uv run python day4/db/load_to_postgres.py   # 내 노트북의 DB에 넣기 (약 4초. 집에서 넣었어도 다시 돌려도 됩니다)
```

![DB와 가짜 AWS를 켠 터미널 화면](img/local-01-compose-up.jpg)

▲ **빨간 네모**: 두 컨테이너가 `Healthy`면 DB와 가짜 AWS가 켜진 것입니다.

`load_to_postgres.py`는 `완료: 46,813행`이 나오면 된 것입니다. 3교시에 넣은 곳은 인터넷의 DB(Neon)이고, 이번에는 내 노트북의 DB입니다. 내 노트북에서 띄우는 화면은 이 DB를 읽습니다.

이제 예측 서버를 올립니다.

```bash
bash day4/lambda/deploy_floci.sh            # 이미지 만들기 → 올리기 → 함수 만들기 (처음 2~3분, 다음부터 30초 안팎)
```

![예측 서버를 가짜 AWS에 올린 터미널 화면](img/local-02-deploy.jpg)

▲ **빨간 네모**: `완료.`와 `PREDICT_URL=` 줄이 나오면 예측 서버가 올라간 것입니다.

화면에 찍힌 1) ~ 6)이 예측 서버를 만드는 순서입니다. 모델 파일이 아직 없으면 먼저 학습부터 하고, 그 모델과 코드를 이미지로 묶고(1), 이미지 보관소 ECR에 올리고(2), 모델 파일은 S3에 따로 올리고(3), 그 이미지로 Lambda 함수를 만들고(4), 부를 주소를 만들고(5), 한 번 불러 봅니다(6). 더 보기: [AWS Lambda란 무엇인가요(AWS 문서)](https://docs.aws.amazon.com/ko_kr/lambda/latest/dg/welcome.html)

```bash
uv run python day4/lambda/check_aws.py      # 예측 서버 검사
```

![예측 서버 검사를 통과한 터미널 화면](img/local-03-check-aws.jpg)

▲ **네모 1**: `예측 서버 검사 통과`가 나오면 된 것입니다. **네모 2**: 이 `PREDICT_URL=` 줄을 복사합니다.

- `1 로그인`의 계정 `000000000000`은 가짜 AWS가 지어낸 번호입니다. 진짜 AWS 계정이 아니고, 로그인한 것도 없습니다.
- `2`의 `x86_64`, `3`의 이미지 이름 끝, `6`의 학습 시각은 내 노트북과 실행한 시각에 따라 다르게 나옵니다. `7`과 마지막 줄의 주소는 가운데가 깁니다. `PREDICT_URL=`부터 끝의 `/`까지 그대로 복사합니다.
- `~/my-energy-service/.env.local`은 3-2절에서 만듭니다. 집에서 미리 돌릴 때는 이 단계를 건너뜁니다.
- `5 역할 권한`은 늘 ⏭️입니다(가짜 AWS는 권한 검사를 하지 않습니다).
- `8`의 '인터넷에서처럼'은 주소(함수 URL)로 불러 본다는 뜻입니다. 이 주소는 내 노트북 안에서만 통합니다.

❌가 나오면 **위에서 처음 나온 ❌부터** 고칩니다. 줄마다 "고치는 법"이 같이 나옵니다.

| 처음 ❌ (`check_aws.py`의 번호) | 뜻 | 고치는 법 |
|---|---|---|
| 1 로그인 `Floci 에 연결할 수 없음` | 가짜 AWS가 꺼져 있음 | Docker Desktop을 켜고 labs 폴더에서 `(cd day4 && docker compose up -d --wait)` |
| 2 Lambda 함수 `ResourceNotFoundException` | 올려 둔 함수가 없음. 가짜 AWS를 껐다 켜면 사라집니다 | `bash day4/lambda/deploy_floci.sh` |
| 4 S3 모델 파일 | 모델 파일이 S3에 없음 | `bash day4/lambda/deploy_floci.sh` |
| 6-1 모델 출처 ⚠️ `image` | 예측은 되지만 S3의 모델을 못 읽음. 이대로면 `update_model.sh`로 바꾼 모델이 반영되지 않음 | 4번을 확인하고 `bash day4/lambda/deploy_floci.sh` |

### 3-2. 내 노트북의 화면에서 예측 확인하기

2교시에 만든 내 폴더에서 화면을 띄웁니다.

```bash
cd ~/my-energy-service
[ -f .env.local ] || cp .env.example .env.local    # 설정 파일이 없을 때만 만들기
npm install                                        # 집에서 해 뒀으면 몇 초, 아니면 1분 안팎
```

Kiro로 `~/my-energy-service` 폴더를 열고, `.env.local`에서 두 줄을 고쳐 저장합니다. 폴더 여는 법은 이렇습니다.

- Kiro에서 **File → Open Folder**를 누릅니다.
- macOS는 홈 폴더의 `my-energy-service`를 고릅니다.
- Windows는 폴더 고르는 창 아래쪽의 **폴더** 칸에 `\\wsl.localhost\Ubuntu-24.04\home\내이름\my-energy-service`를 넣습니다. 주소를 모르면 Ubuntu 창에서 `cd ~/my-energy-service && explorer.exe .`를 칩니다. 탐색기가 열리면 그 주소를 복사합니다.

고칠 두 줄은 아래와 같습니다.

```
PREDICT_URL=http://localhost:4566/lambda-url/…/
LLM_PROVIDER=ollama
```

첫 줄은 방금 복사한 줄 그대로입니다(위에서는 가운데를 `…`로 줄였습니다). 둘째 줄은 내 노트북에서는 키 없이 Ollama를 쓰겠다는 뜻입니다. `gemma3:1b`를 쓰는 사람은 `OLLAMA_MODEL=gemma3:1b`로도 바꿉니다. `.env.local`은 GitHub에 올라가지 않습니다.

```bash
npm run dev                                        # http://localhost:3000
```

![npm run dev를 실행한 터미널 화면](img/local-04-dev.jpg)

▲ **네모 1**: 브라우저에서 이 주소(`http://localhost:3000`)를 엽니다. **네모 2**: `Ready`가 나오면 서비스가 켜진 것입니다. 명령이 끝나지 않고 멈춰 있는 것이 정상입니다.

이 창은 6교시까지 켜 둡니다. 브라우저에서 `http://localhost:3000`을 열고 **예측하기**를 누릅니다.

![내 노트북에서 띄운 서비스 화면: 그래프와 설비별 표, 예측 칸, 챗봇](img/local-05-site.jpg)

▲ **네모 1**: **예측하기**를 누릅니다. **네모 2**: 예측과 실제 kW가 나오면 된 것입니다. **네모 3**: 챗봇에는 여기에 질문을 적고 **보내기**를 누릅니다. **네모 4**: **배포 검사**를 누르면 검사 화면(`/check`)이 열립니다.

| 화면 | 정상이면 |
|---|---|
| 사용량 예측 | 예측 kW와 실제 kW가 나옴 (2025-04-09 14시: 예측 121.8, 실제 126.8) |
| 예측 아래 "모델:" 줄 | `s3://power-models/models/` (S3에서 모델을 받음) |
| 공장 전체 전력 | 3교시에 배포한 사이트와 같은 그래프와 표 |

터미널을 하나 더 열어 검사합니다. http://localhost:3000/check 화면과 같은 검사입니다.

```bash
cd ~/my-energy-service && npm run check
```

![npm run check 결과가 나온 터미널 화면](img/local-07-npm-check.jpg)

▲ **빨간 네모**: ❌가 0이고 `모두 통과`가 나오면 된 것입니다. 배포한 사이트에서는 ⏭️이던 예측 네 줄이 여기서는 ✅입니다.

아래 `/check` 화면은 같은 검사를 브라우저로 보는 것입니다. 둘 중 하나만 하면 됩니다. LLM 검사는 5교시에 합니다.

![내 노트북의 검사 화면(/check)](img/local-06-check.jpg)

▲ **빨간 네모**: LLM까지 확인하려면 **LLM까지 검사**를 누릅니다. 단추 아래에 **모두 통과**가 나오면 된 것입니다.

| 검사 번호 | 검사 | 보는 것 |
|---|---|---|
| 1-1~1-3 | 설정 | `DATABASE_URL`, `PREDICT_URL`, LLM 키가 있는지 (값은 보여 주지 않음) |
| 2-1~2-2 | 데이터 | DB 연결, 표와 행 수 (로컬 46,813행) |
| 3-1~3-2 | 모델 | 예측 서버 호출, 모델을 S3에서 읽었는지 (`s3://power-models/models/`) |
| 4-1 | 전체 | 화면의 "예측하기"와 같은 길: DB → 피처 → Lambda (2025-04-09 14시: 예측 121.8, 실제 126.8) |
| 5-1 | LLM | `--llm` 또는 버튼을 눌렀을 때만 실제 호출 |

표시(✅ ❌ ⚠️ ⏭️) 읽는 법은 이 문서 앞쪽 '검사 표시 읽는 법'에 있습니다. 여기서도 ❌가 여러 개면 맨 위 것부터 고칩니다. 5-1은 시키지 않으면 ⏭️로 나오는 것이 정상입니다.

### 3-3. 모델만 바꾸기: S3 연동 (약 1분)

예측 모델 파일(`model.joblib`)은 Docker 이미지 안에도 있지만, 배포 스크립트가 **S3에도 올려 두고** Lambda는 켜질 때 S3에서 받아 씁니다.
그래서 모델을 다시 학습했을 때 **이미지를 새로 만들지 않고 S3에 올리기만 하면** 예측 서버가 바뀝니다. 설비나 작업 방식이 바뀌면 새 데이터로 다시 학습해야 하니, 모델만 갈아 끼울 수 있으면 편합니다. S3는 인터넷에 있는 큰 파일 창고라고 보면 됩니다([Amazon S3란 무엇인가요](https://docs.aws.amazon.com/ko_kr/AmazonS3/latest/userguide/Welcome.html)).

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
MAX_ITER=50 bash day4/lambda/update_model.sh    # 일부러 덜 배운 모델 → 4월 오차 5.60 → 약 7.03kW
```

화면에서 "예측하기"를 다시 누르면 예측값과 "모델: ... 학습 시각"이 바뀝니다(2025-04-09 14시: 121.8 → 117.3kW). 이미지를 다시 만들지 않았는데 예측 서버가 바뀐 것입니다.

확인했으면 원래 모델로 되돌립니다. 시간이 모자라면 수업이 끝난 뒤에 해도 됩니다.

```bash
bash day4/lambda/update_model.sh                # 원래 설정으로 되돌리기
```

![모델만 바꾸는 두 명령을 실행한 터미널 화면](img/local-08-update-model.jpg)

▲ **네모 1**: `MAX_ITER=50`으로 다시 배우면 4월 오차가 `7.03kW`로 나옵니다. **네모 2**: 둘째 명령으로 되돌리면 `5.60kW`, `max_iter=300`으로 나옵니다.

되돌렸는지는 labs 폴더에서 `cat day4/lambda/model_info.json`으로 봅니다. `max_iter`가 300이면 된 것입니다. 50인 채로 두면 화면의 예측과 검사 4-1이 121.8이 아니라 117.3kW로 나옵니다.

`MAX_ITER`는 트리 모델이 나무를 더해 가며 배우는 횟수입니다(원래 300). 50으로 줄이면 덜 배워서 4월 오차(MAE)가 5.60 → 7.03kW로 커집니다. 4월 공장 전체 평균 약 70kW에 견주면 8%쯤 어긋나던 것이 10%쯤으로 늘어난 것입니다. 5.60kW는 노트북 2-4의 모델(5.40kW)에서 공휴일 피처만 뺀 모델의 값입니다.

| 무엇을 | 어디에 | 바꿀 때 |
|---|---|---|
| 예측 코드(`app.py`), 패키지 | Docker 이미지 → ECR | `deploy_floci.sh` (이미지 다시 만들기, 처음 2~3분) |
| 모델 파일(`model.joblib`) | S3 `power-models/models/` | `update_model.sh` (약 1분) |

### 3-4. 배포한 사이트에서는 왜 예측이 안 되나

내 주소(`….vercel.app`)를 열어 **예측하기**를 눌러 봅니다. 고장이 아니라 그렇게 만든 것입니다.

- 배포한 사이트에서는 **사용량 그래프와 챗봇만** 됩니다. 예측 서버는 내 노트북 안의 가짜 AWS에 있어서 Vercel이 부를 수 없습니다.
- 배포한 사이트에서 "예측하기"를 누르면 오류가 아니라 **"예측 서버는 내 노트북에서만 동작합니다"** 라는 안내가 나옵니다. Vercel에는 `PREDICT_URL`을 넣지 않습니다.

![배포한 사이트에서 예측하기를 누른 화면](img/vercel-16-predict-notice.jpg)

▲ **네모 1**: 배포한 사이트에서 **예측하기**를 누르면, **네모 2**: 이 안내가 나옵니다. 오류가 아닙니다. (같은 코드를 강사의 노트북에서 배포한 환경처럼 띄워 찍은 화면입니다. 시간은 다르게 나올 수 있습니다)

- 배포한 사이트를 검사하면(`/check` 화면, `npm run check -- 주소`) 예측에 걸린 네 줄(검사 1-2, 3-1, 3-2, 4-1)이 ❌가 아니라 ⏭️(건너뜀)로 나옵니다.
- 실제 서비스라면 예측 서버도 인터넷에 올립니다(AWS Lambda 등). 그때도 같은 이미지와 같은 종류의 명령을 씁니다. 주소가 달라지고, 로그인과 권한을 주는 일이 더 듭니다. 이 과정에서는 올리지 않습니다. 결과물은 GitHub 저장소로 내고, 예측은 내 노트북에서 시연합니다.

### 3-5. Kiro Powers(MCP)로 AWS 다루기 (약 5분, 가짜 AWS)

Powers는 MCP 연결과 사용 요령을 한 묶음으로 만든 것입니다. MCP는 Kiro가 바깥 도구를 쓰게 꽂아 주는 연결입니다. 충전 단자를 USB-C 하나로 맞춘 것처럼, AI와 도구를 잇는 방법을 하나로 정한 공개 규격입니다. 그래서 도구 쪽에서 한 번 만들어 두면 Kiro뿐 아니라 Claude, ChatGPT, VS Code에서도 쓸 수 있습니다. 더 보기: [MCP 소개(영어)](https://modelcontextprotocol.io/docs/getting-started/intro) · [Kiro Powers(영어)](https://kiro.dev/docs/powers/)

오늘은 1일차에 연결한 MCP 서버를 씁니다. Kiro 채팅에 아래 두 가지를 차례로 시킵니다.

1. **문서 찾기 (aws-knowledge MCP)**: "Lambda 함수 URL이 무엇인지 aws-knowledge로 찾아 설명해 줘"
2. **일 시키기 (터미널 명령)**: "가짜 AWS(Floci, http://localhost:4566)에 있는 power-predict Lambda 함수의 상태와 S3 버킷 power-models 의 파일 목록을 aws 명령으로 확인해 줘. 키는 둘 다 test, 리전은 us-east-1 이야." Kiro가 터미널에서 `aws lambda ...`를 실행하려고 하면 명령을 읽어 보고 허락합니다. 함수 `power-predict`와 파일 `model.joblib`, `model_info.json`이 답에 나오면 된 것입니다.

- Windows는 1일차에 Kiro 터미널 기본값을 **Ubuntu-24.04 (WSL)** 로 맞춰 두었어야 Kiro가 `aws`·`npm`·`uv`를 Ubuntu에서 실행합니다([Kiro 가이드 3단계](../../guides/kiro-setup-guide.md#windows-kiro가-ubuntuwsl2를-쓰게-맞추기)). Kiro가 "`aws` 용어가 ... 인식되지 않습니다"라고 하면 그 설정이 빠진 것입니다(`Ctrl + Shift + P` → Terminal: Select Default Profile).

**시간이 남으면** 같은 것을 손으로도 해 봅니다. 가짜 AWS에는 `aws` 명령이 그대로 통합니다. 첫 줄은 명령이 내 노트북으로 가게 하는 설정입니다. `test`는 진짜 키가 아닙니다(가짜 AWS는 아무 값이나 받습니다).

```bash
export AWS_ENDPOINT_URL=http://localhost:4566 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_DEFAULT_REGION=us-east-1
aws lambda list-functions --query 'Functions[].FunctionName'    # 함수 목록: power-predict
aws s3 ls s3://power-models/models/                             # S3의 모델 파일: model.joblib, model_info.json
```

## 4. LLM 기능과 키 관리 (5교시)

배포한 사이트에 LLM 기능을 켭니다. 이 템플릿의 LLM 기능은 **사용량을 묻고 리포트를 받는 챗봇**(화면 제목은 "에너지 도우미")입니다. LLM을 부르려면 API 키가 필요하고, 키는 코드가 아니라 Vercel 환경변수에 둡니다. 순서는 이렇습니다: 키를 넣어 켜고(4-1), 리포트를 받아 보고(4-3), 그 형식을 서비스에 붙입니다(4-4).

### 4-1. Vercel에 LLM 키 넣기

프로젝트 왼쪽 **Environment Variables**. Neon이 넣은 변수가 이미 20개쯤 있습니다(`DATABASE_URL`, `PG…`, `POSTGRES_…`, `AWS_…` 등). **우리 앱은 그 가운데 `DATABASE_URL`만 씁니다. 나머지는 지우지 말고 그대로 둡니다.**

![Neon이 넣은 환경변수](img/vercel-08-env-list.jpg)

▲ **네모 1**: 왼쪽 메뉴에서 **Environment Variables**를 누릅니다. **네모 2**: **Add Environment Variable**을 눌러 변수를 넣습니다.

**Add Environment Variable**로 아래 표의 `LLM_PROVIDER`와 LLM 키를 하나씩 넣습니다. Type의 **Config**는 나중에 다시 볼 수 있는 보통 설정이고, **Secret**은 저장하면 다시 볼 수 없는 비밀 값입니다. 키는 꼭 Secret으로 넣습니다.

| 이름 | 값 | Type |
|---|---|---|
| `LLM_PROVIDER` | `gemini` (또는 `upstage`. Vercel 에서는 `ollama` 불가) | Config |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini 키 (노트북 `.env`의 `GEMINI_API_KEY`와 **이름이 다름**) | **Secret** |
| `UPSTAGE_API_KEY` | Upstage 키 (크레딧이 있을 때만. 새 계정은 `403`) | Secret |
| `PREDICT_URL` | **Vercel에는 넣지 않습니다.** 예측 서버는 내 노트북에서만 돕니다 | |
| `DATABASE_URL` | Neon 이 자동으로 넣음 (직접 넣지 않음) | |

`ollama`를 쓸 수 없는 것과 `PREDICT_URL`을 넣지 않는 것은 같은 이유입니다. Ollama도 가짜 AWS(Floci)도 내 노트북 안(`localhost`)에서만 돕니다.

> **Gemini 키 이름 주의**: 노트북(`labs/.env`)에서는 `GEMINI_API_KEY`, 이 서비스(Vercel, `.env.local`)에서는 **`GOOGLE_GENERATIVE_AI_API_KEY`** 입니다. 값은 같은 키를 넣습니다.

![LLM_PROVIDER 넣기 (Config)](img/vercel-09-add-env.jpg)

▲ **네모 1**: **Config**를 고릅니다. **네모 2**: **Key**에 `LLM_PROVIDER`, **Value**에 `gemini`를 적습니다. **네모 3**: **Save**를 누릅니다.

![키 넣기 (Secret: 저장하면 다시 볼 수 없음)](img/vercel-10-add-key.jpg)

▲ **네모 1**: **Secret**을 고릅니다. **네모 2**: **Key**에 `GOOGLE_GENERATIVE_AI_API_KEY`를 적고 **Value**에 Gemini 키를 붙여 넣습니다. **네모 3**: **Save**를 누릅니다.

다 넣었으면 2-3절처럼 **Redeploy**합니다. **환경변수를 바꾸면 꼭 Redeploy** 해야 반영됩니다.

### 4-2. LLM까지 검사하기

```bash
cd ~/my-energy-service
npm run check -- https://내-주소.vercel.app --llm    # LLM을 실제로 한 번 부릅니다
```

❌가 없어지고 "모두 통과"가 나옵니다. ✅ 5, ⏭️ 4이면 된 것입니다(예측에 걸린 네 줄은 그대로 ⏭️). `/check` 화면에서는 **LLM까지 검사** 단추가 같은 일을 합니다. ❌가 나오면 2-4절의 표를 봅니다.

### 4-3. 챗봇에 묻고 리포트 받기

배포한 내 사이트의 챗봇에 차례로 물어봅니다.

1. "지난주 전기를 가장 많이 쓴 설비 3개와 역률이 낮은 설비를 알려 줘"

   ![배포한 사이트와 챗봇](img/vercel-14-site.jpg)

   ▲ **네모 1**: **총 사용량**과 **최대** 값이 나오면 DB에서 데이터를 읽어 온 것입니다. **네모 2**: 챗봇이 표에 있는 숫자로 답하면 LLM까지 된 것입니다.

2. **지난주 사용량 리포트를 쓰게 합니다.**

   ```
   지난주 전력 사용을 세 줄 리포트로 써 줘. 가장 많이 쓴 설비와 역률이 낮은 설비를 넣어 줘
   ```

   노트북 2-6에서 LLM에게 리포트를 쓰게 한 것을, 이번에는 서비스 안에서 합니다. 그때처럼 숫자는 코드가 DB에서 집계해 주고 LLM은 글만 씁니다.

3. **리포트를 왼쪽 표와 견줍니다.** 가장 많이 쓴 설비는 6호기(2,160.4 kWh)입니다. 역률이 낮은 설비는 표에 주황색으로 나온 네 대입니다(호이스트 64.5%, 예비건조기 65.6%, 분쇄기(1) 67.4%, 분쇄기(2) 67.6%). 리포트에 이 가운데 몇 대가 나왔는지 봅니다.

LLM의 문장은 물을 때마다 조금씩 다릅니다. **순위나 "가장 낮은" 같은 비교는 틀릴 수 있습니다.** 점검한 노트북의 작은 모델(`gemma3:4b`)로 네 번 시험했을 때 가장 많이 쓴 설비와 그 사용량은 늘 맞았지만, 역률이 가장 낮은 호이스트를 빼고 분쇄기(1)을 가장 낮다고 쓴 답이 있었습니다. 그래서 리포트는 보내기 전에 표와 견주어 봅니다.

> 템플릿 챗봇은 **4/7~4/13 설비별 합계만** 알고, 모르는 건 "모른다"고 답하게 만들었습니다(지어내지 않게). "4월 9일 사용량"처럼 범위 밖을 물으면 모른다고 합니다. 일별 데이터도 알게 하는 것이 미니 프로젝트 과제 예시입니다(조회 함수를 하나 더 만들어 그 결과를 instructions(챗봇에게 미리 주는 역할과 조건. 노트북 2-3의 `ROLE`과 같은 자리)에 넣는 방식으로. LLM이 SQL을 직접 쓰게 하지는 않습니다. 4-5절 참고).
>
> ![범위 밖(4월 9일)을 물으면 모른다고 답하는 화면](img/vercel-15-chat-out-of-range.jpg)
>
> ▲ **빨간 네모**: 범위 밖인 4월 9일을 물으면 챗봇이 지어내지 않고 알 수 없다고 답합니다.

### 4-4. 리포트 형식을 서비스에 붙이기

4-3절에서는 물을 때마다 "세 줄 리포트로"라고 적었습니다. 이번에는 그 지시를 코드에 넣어, 짧게 물어도 리포트로 답하게 합니다. 코드 한 줄을 고쳐 올리면 Vercel이 저절로 다시 배포합니다.

1. `~/my-energy-service/src/app/api/chat/route.ts`를 엽니다(실습 저장소의 `labs/day4/service`가 아닙니다. 거기서 고친 것은 내 GitHub 저장소로 올라가지 않습니다).
2. `instructions:` 아래 따옴표 안의 `짧게 답하세요`를 `공장장에게 보고하듯 세 줄 리포트로 답하세요`처럼 바꾸고 저장합니다. 따옴표와 `+`는 그대로 둡니다.
3. GitHub에 올립니다.

   ```bash
   cd ~/my-energy-service
   git add . && git commit -m "리포트 형식" && git push
   ```

4. 1분쯤 뒤 **배포한 내 사이트**에서 "지난주 어땠어?"라고 짧게 묻습니다. 세 줄 리포트로 답하면 된 것입니다. 숫자는 이번에도 표와 견줍니다. `npm run dev`가 켜져 있으면 http://localhost:3000 에서는 저장하자마자 바뀝니다. 새 배포가 생기지 않으면 맨 아래 '문제 해결'의 "`git push`는 됐는데" 줄을 봅니다.

### 4-5. 키 관리 규칙

API 키는 비밀번호와 같습니다. 새면 남이 내 이름으로 LLM을 써서 내 한도가 줄고, 유료 키라면 요금이 내 앞으로 나옵니다. 그래서 아래를 지킵니다.

- 키는 **`.env.local`(로컬)과 Vercel 환경변수(배포)** 에만 둡니다. 코드, 노트북, 슬랙, GitHub 에 붙여 넣지 않습니다.
- 키는 **API 계층(서버)** 에서만 읽습니다(`src/lib/llm.ts`. `/api/chat`이 불러 씁니다).
- **키 이름 앞에 `NEXT_PUBLIC_`을 붙이지 않습니다.** 그 이름이 붙은 값은 브라우저로 내려가 누구나 볼 수 있습니다. 화면 코드(`components/`)에 키 글자를 직접 적는 것도 마찬가지입니다. Kiro가 "화면에서 키가 안 읽힌다"며 이렇게 고치려 하면 받아들이지 않습니다.
- **챗봇에 DB를 붙일 때는 정해진 조회 함수만** 부르게 합니다(`src/lib/power.ts`처럼). LLM이 SQL(DB에 일을 시키는 말, 노트북 3-2)을 직접 만들어 실행하게 하면, 채팅창에 "표를 지워"라고 쓰는 것만으로 DB가 지워질 수 있습니다(Vercel이 넣어 준 `DATABASE_URL`은 지우기까지 되는 계정입니다). 이렇게 입력 글로 LLM이 원래 지시를 벗어나게 하는 것을 **프롬프트 인젝션**이라고 합니다. 보안 단체 OWASP가 만든 LLM 위험 목록의 첫 번째 항목입니다([OWASP 설명, 영어](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)).
- **챗봇도 주소를 아는 사람은 누구나 쓸 수 있고, 그만큼 내 키의 한도가 줄어듭니다.** 이 템플릿에는 로그인이나 횟수 제한이 없습니다. 주소를 아무 데나 퍼뜨리지 않습니다.

키와 함께 지킬 것이 하나 더 있습니다. 배포한 주소는 누구나 열 수 있으니 **원본 데이터는 올리지 말고 집계 결과만** 보여 줍니다.

### 4-6. (시간이 남으면) Kiro에게 브라우저로 확인시키기 (playwright / Aside MCP)

1일차에 연결한 **playwright MCP**로 배포한 사이트를 Kiro가 직접 열어 보게 할 수 있습니다. 로그인이 필요한 Vercel 대시보드까지 맡기려면 **Aside MCP**(선택, [Kiro 가이드 6-6](../../guides/kiro-setup-guide.md))를 씁니다.

| 하고 싶은 일 | 쓸 것 | Kiro에게 |
|---|---|---|
| 내 사이트 `/check`의 ❌ 확인 | playwright | "https://내-주소.vercel.app/check 를 열어 ❌ 항목과 고치는 법을 표로 정리해 줘" |
| 화면이 잘 나오는지 | playwright | "내 사이트를 열어 그래프와 표가 보이는지, 챗봇에 '지난주 가장 많이 쓴 설비'를 물어 답을 알려 줘" |
| Vercel 설정 확인 | Aside | "Vercel 대시보드에서 my-energy-service 의 환경변수 이름 목록과 최근 배포 상태를 알려 줘" |

- Aside는 **내 계정으로** 움직입니다. 환경변수 값 보기, 삭제, 결제, 권한 변경은 시키지 않습니다. 이메일 인증 코드·GitHub 권한 허용·비밀번호는 사람이 직접 합니다(강사 시험 때도 이 단계는 사람이 했습니다).
- 화면 캡처를 자료에 쓸 때는 계정 이름·이메일·다른 프로젝트 이름이 찍히지 않게 가립니다.

검사에 ❌가 없으면 내 주소를 휴대폰으로도 열어 봅니다. 그래프와 챗봇이 되고, 예측 칸에는 안내가 나옵니다.

## 5. 개인 미니 프로젝트 (6교시)

템플릿을 내 주제로 바꿔 다시 배포합니다. 지금까지 쓴 **`~/my-energy-service`** 폴더를 Kiro로 열고 합니다. 4교시에 켠 `npm run dev`가 켜져 있으면 고친 것이 http://localhost:3000 에 바로 보입니다. 꺼져 있으면 `cd ~/my-energy-service && npm run dev`로 다시 켭니다.

AI에게 "이거 만들어 줘"라고 바로 시키는 방식(바이브 코딩이라고도 합니다)은 빠르지만, 고칠 곳이 여러 파일이면 AI가 내 뜻과 다르게 짐작하기 쉽습니다. 그래서 무엇을 만들지 글로 먼저 정하고 그 글대로 시키는 **스펙 기반 개발**을 함께 씁니다. 공사 전에 도면을 그려 맞춰 보는 것과 같습니다. Kiro에서는 이 기능을 Specs라고 부릅니다([Kiro Specs 문서, 영어](https://kiro.dev/docs/specs/)).

먼저 Kiro **Specs**로 무엇을 바꿀지 정하고(요구사항 → 설계 → 작업), 작업 목록대로 Kiro에게 시킵니다. 1교시에 적어 둔 요구사항 한 줄(`WHEN … THE SYSTEM SHALL …`)이 있으면 그 문장으로 시작합니다. Kiro 채팅을 **Spec** 모드로 바꾸고 그 문장을 넣으면 세 문서(요구사항, 설계, 작업 목록)가 차례로 만들어집니다.

![Kiro 채팅에서 Spec을 고르고 요구사항을 넣은 화면](img/kiro-01-spec.jpg)

▲ **네모 1**: **Spec**을 누릅니다. **네모 2**: 요구사항 한 줄을 넣습니다. **네모 3**: 보내기를 누릅니다.

Kiro가 두 번 되묻습니다. 둘 다 **Recommended**(추천)라고 표시된 것을 고르고 **Submit answer**를 누릅니다.

![기능 추가인지 버그 수정인지 묻는 화면](img/kiro-02-feature.jpg)

▲ **네모 1**: 새 기능을 만드는 것이니 **Build a Feature**를 고릅니다. **네모 2**: **Submit answer**를 누릅니다.

![무엇부터 쓸지 묻는 화면](img/kiro-03-requirements.jpg)

▲ **네모 1**: **Requirements**(요구사항부터)를 고릅니다. **네모 2**: **Submit answer**를 누릅니다.

1분쯤 지나면 `requirements.md`가 만들어지고, 다음 단계로 갈지 묻습니다. **먼저 문서를 읽습니다.** 내가 적지 않은 요구사항이 더 들어가 있기도 합니다.

![요구사항 문서를 다 쓴 뒤 묻는 화면](img/kiro-04-review.jpg)

▲ **네모 3**: **View changes**로 만들어진 문서를 읽습니다. **네모 1**: 괜찮으면 설계 단계로 갑니다. **네모 2**: 고칠 것이 있으면 이것을 고르고 말로 적습니다. 문장은 그때마다 조금씩 다르게 나옵니다.

바꿀 것의 예:

| 바꾸고 싶은 것 | Kiro에게 |
|---|---|
| 그래프 | "공장 전체 대신 설비를 골라 볼 수 있게 드롭다운을 추가해 줘" |
| 새 API | "/api/cost 를 만들어 시간대별 요금(경부하·중간·최대부하)을 계산해 줘. 단가는 ~/dongui-2026-winter-ai-camp-student/labs/common/tariff.py 와 같게" |
| 예측 | "예측 화면에서 하루 24시간을 한 번에 예측해 그래프로 보여 줘. 예측 서버는 24번 따로 부르지 말고 `instances`에 24개를 담아 한 번만 불러 줘" |
| 챗봇 | "챗봇이 역률이 낮은 설비를 물으면 표의 숫자로 답하게 instructions 를 고쳐 줘" |
| 디자인 | "카드 색과 글자 크기를 공장 관제 화면처럼 바꿔 줘" |

> 여러 건을 예측할 때는 꼭 `{"instances": [...]}` 한 번으로 보냅니다(`instances`는 예측할 것 여러 건을 한꺼번에 담는 칸입니다. `lambda/app.py`가 이미 받습니다). 예측 서버를 24번 동시에 부르면 가짜 AWS가 요청마다 예측 서버를 새로 켜려다 느려지고 대부분 실패(`502`)합니다. 점검한 노트북에서는 24번 동시 호출이 40초쯤 걸려 한두 건만 성공했고, 한 번에 담아 보내면 0.1초 안에 24건이 모두 돌아왔습니다.
>
> 예측을 바꾼 것은 **배포한 사이트에서는 볼 수 없습니다**(3-4절). 내 노트북의 http://localhost:3000 에서 확인하고, 그 화면을 캡처해 올립니다.

바꾼 뒤에는 이 순서로 올립니다.

1. `npm run build`가 통과하는지 봅니다.

   ![npm run build가 통과한 터미널 화면](img/local-09-build.jpg)

   ▲ **네모 1**: `Compiled successfully`가 나오고, **네모 2**: 끝에 `Route (app)` 표가 나오면 `npm run build`가 통과한 것입니다.

2. GitHub에 올립니다. Vercel이 자동으로 다시 배포합니다.

   ```bash
   cd ~/my-energy-service
   git add . && git commit -m "바꾼 내용" && git push
   ```

3. 배포가 끝나면 `npm run check -- https://내-주소.vercel.app`로 다시 검사합니다.

Specs를 처음 써 본다면 [`specs-example/`](specs-example/)의 예시(드롭다운 추가)를 Kiro 프로젝트의 `.kiro/specs/` 에 복사해 보고 시작하세요.

**수업이 끝나기 전에** [`../day5/mini_share.md`](../day5/mini_share.md)의 틀을 채워 슬랙 `#미니프로젝트` 채널에 올립니다. 다 못 끝냈어도 된 데까지 올립니다. 배포를 못 했거나 예측을 바꿨으면 내 노트북 화면의 캡처나 Spec 문서를 붙입니다. 내일(5일차) 1교시에는 못 끝낸 것을 마저 하고, 올린 글을 서로 열어 봅니다.

## 6. 수업이 끝나면: 끄기

끄기만 합니다. 지우는 것은 1/15 발표 뒤에 [정리 가이드](../../guides/cleanup-guide.md)대로 합니다.

1. labs 폴더에서 `bash cleanup.sh`를 실행합니다. 3·4일차 Docker 컨테이너를 끄고, 아직 켜져 있는 것을 알려 줍니다. 지우는 것은 없습니다.

   ```bash
   cd ~/dongui-2026-winter-ai-camp-student/labs
   bash cleanup.sh
   ```

   ![bash cleanup.sh를 실행한 터미널 화면](../../guides/img/cleanup-01-stop.jpg)

   ▲ **네모 1**: 이 줄이 나오면 수업용 Docker 컨테이너가 모두 꺼진 것입니다. **네모 2**: **아직 켜져 있는 것**에 나온 것을 아래 2번처럼 직접 끕니다.

2. 알려 준 것을 끕니다. `npm run dev`는 그 창에서 `Ctrl + C`, JupyterLab은 `Ctrl + C` 두 번, Docker Desktop은 고래 아이콘 → Quit Docker Desktop.
3. (Windows만) Docker Desktop을 끈 뒤 PowerShell에서 `wsl --shutdown`을 실행하면 WSL이 잡고 있던 메모리가 바로 돌아옵니다. 열려 있는 Ubuntu 창이 모두 닫히니 하던 일을 저장한 뒤에 합니다.

- **DB에 넣은 데이터는 남습니다.** 컨테이너를 꺼도 볼륨(데이터를 따로 두는 저장 공간)에 남아 있습니다.
- **가짜 AWS(Floci)에 올린 것은 사라집니다.** 다시 켠 뒤 예측을 쓰려면 `bash day4/lambda/deploy_floci.sh`를 한 번 더 실행합니다. 끝에 나오는 `PREDICT_URL=` 주소는 전과 같아서 `.env.local`은 그대로 둡니다(다르게 나오면 그 줄로 바꿉니다).
- **다시 켤 때**는 Docker Desktop을 켜고 labs 폴더에서 `(cd day4 && docker compose up -d --wait)`, 서비스 폴더(`~/my-energy-service`)에서 `npm run dev`. 3일차 것을 켜는 법까지는 [정리 가이드](../../guides/cleanup-guide.md) 1절 '다시 켤 때'에 있습니다.
- `docker compose down`만 하면 Floci가 따로 띄운 컨테이너(`floci-aws-ecr-registry`)가 남습니다. `cleanup.sh`는 그것까지 끕니다.
- 오늘 올린 Vercel 사이트와 DB는 **지우지 않습니다**(팀 프로젝트와 1/15 발표에 씁니다). 지우는 것은 **1/15 발표가 끝난 뒤에** 합니다. 키 삭제와 Vercel 사이트·DB까지 포함한 전체 순서는 [정리 가이드](../../guides/cleanup-guide.md) 2절에 있습니다.

## 문제 해결

| 증상 | 해결 |
|---|---|
| 배포한 사이트에 "DB에 연결하지 못했습니다" | 3교시 전에는 정상입니다. 3교시 뒤에도 나오면 2-1절의 Connect와 2-3절의 Redeploy를 했는지 |
| 내 노트북 화면에 "DB에 연결하지 못했습니다" | labs 폴더에서 `(cd day4 && docker compose ps)` 로 postgres 가 떠 있는지, `load_to_postgres.py` 를 돌렸는지 |
| "PREDICT_URL 이 설정되지 않았습니다" | `.env.local` 에 PREDICT_URL 넣고 `npm run dev` 다시 실행 |
| 예측 서버 오류 / 연결 실패 | labs 폴더에서 `uv run python day4/lambda/check_aws.py` (대개 가짜 AWS를 껐다 켜서 함수가 사라진 것 → `bash day4/lambda/deploy_floci.sh` 다시) |
| 배포한 사이트의 예측 칸에 "예측 서버는 내 노트북에서만 동작합니다" | 고장이 아닙니다(3-4절). 예측은 내 노트북의 http://localhost:3000 에서 봅니다 |
| 어디가 안 되는지 모르겠음 | 서비스는 `npm run check` 또는 `/check`, 예측 서버는 `check_aws.py`. **처음 나온 ❌부터** 고치기 |
| 챗봇 "API_KEY 가 없습니다" | `.env.local` 에 키 넣기, 또는 `LLM_PROVIDER=ollama` (로컬만) |
| `docker compose up -d`에서 `port is already allocated` | 3일차 것이 켜져 있습니다. labs 폴더에서 `(cd day3 && docker compose down)` 후 다시. 그래도 `5432`가 겹치면 내 노트북에 설치된 Postgres를 끄기(macOS `brew services stop postgresql`) |
| `git pull`이 `Your local changes ... would be overwritten`으로 멈춤 | 내가 고친 파일과 새 자료가 겹쳤습니다. `git stash` → `git pull` → `git stash pop` 순서로. 마지막에 `CONFLICT`가 나오면 강사에게 |
| 첫 예측이 몇 초 걸림 | 고장이 아닙니다. 가짜 AWS는 5분쯤 안 부르면 예측 서버(Lambda)를 꺼 두었다가, 다음 요청이 올 때 다시 켭니다(콜드 스타트). 한 번 더 누르면 빠릅니다 |
| `git push`에서 아이디·비밀번호를 물음 | `gh auth login`을 먼저 하고 다시 (GitHub 비밀번호로는 push가 안 됩니다) |
| `git commit`이 `Author identity unknown`으로 멈춤 | git에 내 이름·메일이 없습니다. '수업 전에 집에서 한 번' ①의 `git config` 둘째·셋째 줄을 실행하고 `git commit -m "첫 배포"`부터 다시 |
| `git push`는 됐는데 Vercel에 새 배포가 안 생기거나 막힘 | 커밋에 적힌 메일이 GitHub 계정 메일과 다른 경우입니다. `git config user.email`로 보고 '수업 전에 집에서 한 번' ①처럼 고친 뒤, 빈 커밋을 하나 더 올립니다: `git commit --allow-empty -m "배포" && git push` |
| 예측 아래 "모델: image" | Lambda가 S3에서 모델을 못 받아 이미지 안의 모델을 쓰는 중(예측은 됨). labs 폴더에서 `bash day4/lambda/deploy_floci.sh`를 다시 실행 |
| `docker push` 실패 (HTTPS 오류) | Floci 를 이 폴더의 docker-compose 로 띄웠는지 확인 (`FLOCI_SERVICES_ECR_URI_STYLE=path` 필요) |

