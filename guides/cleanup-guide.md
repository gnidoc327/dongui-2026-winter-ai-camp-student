# 정리 가이드: 끄기와 지우기

실습을 하고 나면 세 군데에 무언가 남습니다.  
이 가이드는 그것을 **언제, 무엇을, 어떻게** 끄고 지우는지 정리한 것입니다.

| 어디에 | 무엇이 남나 | 그냥 두면 |
|---|---|---|
| 내 노트북 (켜져 있는 것) | JupyterLab, Docker 컨테이너와 Docker Desktop, 메모리에 올라온 LLM | 노트북이 느려지고 배터리가 빨리 닳습니다 |
| 인터넷 | Vercel 사이트와 DB, GitHub 저장소, API 키 | 누구나 열 수 있는 주소와, 여러 곳에 붙여 넣은 키가 계속 살아 있습니다 |
| 내 노트북 (디스크) | LLM 모델 파일, Docker 이미지와 볼륨(뜻은 [3-1절](#3-1-docker-데이터-끄기만-해서는-지워지지-않습니다)), 실습 환경 | 10GB 넘는 공간을 계속 차지합니다 |

| 언제 | 할 일 | 어디를 보나 |
|---|---|---|
| 수업이 끝날 때마다 | **끄기** (지우는 것 없음) | [1절](#1-수업이-끝날-때마다-끄기) |
| 발표(1/15)가 끝난 뒤 | 인터넷에 올린 것 정리, 키 삭제, 받은 실제 데이터 삭제 | [2절](#2-발표115가-끝난-뒤-인터넷에-올린-것) |
| 발표(1/15)가 끝난 뒤, 원하는 만큼 | 노트북에서 지우기, 바꾼 설정 되돌리기 | [3절](#3-발표-뒤-원하는-만큼-노트북에서-지우기), [4절](#4-바꾼-설정-되돌리기) |

> **발표(1/15) 전에는 2절과 3절을 하지 않습니다.**  
> 팀 프로젝트가 API 키와 받은 실제 데이터, 내 노트북의 DB와 예측 서버를 계속 씁니다.

---

## 1. 수업이 끝날 때마다: 끄기

> **내 실습 서버로 하는 사람**은 `npm run dev`를 켠 창에서 `Ctrl + C`, Kiro CLI에서 `/quit`을 하고 브라우저 탭을 닫으면 됩니다.  
> 서버는 강사가 끄고 켭니다.
>
> 아래는 내 노트북(WSL2, macOS)으로 하는 사람의 순서입니다.

Windows는 **WSL2(Ubuntu) 터미널**, macOS는 **터미널**에서 실행합니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
bash cleanup.sh
```

`cleanup.sh`가 하는 일은 두 가지이고, **지우는 것은 없습니다.**

- 3·4일차 Docker 컨테이너(Docker가 켜 둔 프로그램)를 끕니다.  
  3일차의 벡터 DB, 4일차의 DB와 가짜 AWS입니다.
  - DB에 넣은 데이터는 그대로 남습니다.
  - 가짜 AWS(Floci)에 올린 것만 끌 때 사라집니다.
  - 다시 켜는 법은 아래 '다시 켤 때'에 있습니다.
- Ollama가 메모리에 올려 둔 모델을 내립니다(그냥 둬도 마지막으로 쓴 지 5분쯤 뒤에 저절로 내려갑니다).

끝나면 **"아직 켜져 있는 것"** 을 알려 줍니다.  
이것들은 저장하지 않은 작업이 있을 수 있어서 직접 끕니다.

![bash cleanup.sh를 실행한 터미널 화면](img/cleanup-01-stop.jpg)

▲ **네모 1**: 이 줄이 나오면 수업용 Docker 컨테이너가 모두 꺼진 것입니다.<br>**네모 2**: **아직 켜져 있는 것**에 나온 것은 아래 표를 보고 직접 끕니다(이 그림에서는 4일차 서비스와 Docker Desktop).

| 켜져 있는 것 | 끄는 법 |
|---|---|
| JupyterLab | 노트북을 저장하고(`Ctrl/Cmd + S`), JupyterLab을 켠 창에서 `Ctrl + C`를 두 번 |
| `npm run dev`(4일차 서비스), Gradio 앱, 예제 | 그것을 켠 창에서 `Ctrl + C` |
| Docker Desktop | 고래 아이콘(Windows는 작업 표시줄 오른쪽 아래, macOS는 메뉴 막대) → **Quit Docker Desktop** |
| Kiro IDE | 창을 닫습니다 |
| (macOS) Ollama | 그대로 둬도 됩니다.<br>끄려면 메뉴 막대의 Ollama 아이콘 → Quit Ollama |

**Windows만**: WSL2(Ubuntu) 터미널을 닫아도 WSL은 한동안 메모리를 잡고 있습니다.  
바로 돌려받으려면 이렇게 합니다.

1. 하던 일을 저장합니다.  
   열려 있는 WSL2(Ubuntu) 터미널이 모두 닫힙니다.
2. Docker Desktop을 종료합니다.
3. **PowerShell**에서 아래를 실행합니다.

```powershell
wsl --shutdown
```

지금 무엇이 켜져 있는지만 보고 싶으면 `bash cleanup.sh --status` 를 씁니다(아무것도 끄지 않습니다).

![bash cleanup.sh --status를 실행한 터미널 화면](img/cleanup-02-status.jpg)

▲ **빨간 네모**: 4일차 서비스까지 끈 뒤라 **아직 켜져 있는 것**에 Docker Desktop만 남았습니다.

### 다시 켤 때

**내 실습 서버**는 켜지면 DB와 가짜 AWS, 예측 서버까지 저절로 켜집니다.  
서비스 화면만 `cd ~/my-energy-service && npm run dev`로 켭니다.

**내 노트북(WSL2, macOS)** 은 이 순서로 켭니다.

1. Docker Desktop을 켭니다.
2. labs 폴더에서 쓸 것 하나만 켭니다.  
   3일차 것과 4일차 것은 같은 포트(프로그램마다 따로 쓰는 문 번호) 4566을 써서 동시에 켤 수 없습니다.
   - 4일차 서비스의 DB와 가짜 AWS: `(cd day4 && docker compose up -d --wait)`
   - 3일차 벡터 DB(문서 검색, RAG): `(cd day3 && docker compose up -d)`
3. 4일차 서비스에서 예측을 쓰려면 `bash day4/lambda/deploy_floci.sh`를 다시 실행해 예측 서버를 다시 올립니다.
   - 가짜 AWS(Floci)에 올린 것은 끌 때 사라지기 때문입니다.
   - 끝에 나오는 `PREDICT_URL=` 주소는 전과 같아서 `.env.local`은 그대로 둡니다(다르게 나오면 그 줄로 바꿉니다).
   - DB에 넣은 데이터는 그대로 있습니다(4일차의 전력 데이터, 3일차의 문서 조각).
4. 4일차 서비스 화면은 서비스 폴더에서 `npm run dev`로 켭니다.

---

## 2. 발표(1/15)가 끝난 뒤: 인터넷에 올린 것

위에서부터 차례로 합니다.

- ②·③은 꼭 합니다.
- ①은 남길지 지울지 고릅니다(실제 데이터로 배포한 DB만은 꼭 지웁니다).
- ④·⑤는 원하면 합니다.

> 4일차의 예측 서버는 여기서 지울 것이 없습니다.  
> 내 노트북 안의 가짜 AWS(Floci)에서만 돌렸기 때문입니다.
>
> 노트북에 남은 Docker 데이터는 3절에서 지웁니다.

### ① Vercel 사이트와 DB (고르기: 남길지 지울지)

배포한 주소(`...vercel.app`)는 누구나 열 수 있습니다.

**과정에서 받은 실제 데이터로 배포했다면 DB는 고르지 않고 꼭 지웁니다.**

- 팀 프로젝트에서 실제 데이터를 하루 단위로 묶어 올린 DB가 여기에 듭니다.
- 수업용 데이터만 넣은 사이트와 DB(4일차에 만든 내 것)는 아래에서 고릅니다.

| 고르기 | 하는 일 | 알아 둘 것 |
|---|---|---|
| 남겨 둡니다 (포트폴리오) | 할 일 없음 | 그래프는 계속 보입니다.<br>챗봇은 보는 사람이 자기 키를 넣어야 답합니다.<br>예측 칸은 지금처럼 "예측 서버는 내 노트북에서만 동작합니다" 안내가 나옵니다 |
| 지웁니다 | 아래 순서대로 | 지운 DB는 Neon이 7일 동안 보관했다가 없앱니다 |

지울 때는 **DB를 먼저, 프로젝트를 나중에** 지웁니다.

> 프로젝트를 지울 때 함께 지워지는 것은 배포·주소·환경변수·설정입니다.  
> DB는 Storage에서 따로 지워야 합니다.

1. **DB 지우기**
   - https://vercel.com 에서 **Storage** → 내 DB(예: `energy-db`) → **Settings** → **Delete Database**를 누릅니다.
   - DB 이름과 팀 이름을 적고 체크한 뒤 **Delete Database**.
   - **`Database deleted`가 나올 때까지 창을 옮기지 않습니다.**  
     먼저 옮기면 연결만 끊기고 DB가 남을 수 있습니다. **Storage** 목록에 아직 있으면 한 번 더 지웁니다.

   ![Storage에서 지울 DB 고르기](img/crop-cleanup-05-vercel-storage.jpg)

   ▲ **네모 1**: 왼쪽 메뉴에서 **Storage**를 누릅니다.<br>**네모 2**: 지울 DB(`energy-db`)를 누릅니다.

   ![DB 설정의 삭제 단추](img/crop-cleanup-06-db-delete.jpg)

   ▲ **네모 1**: 왼쪽 메뉴에서 **Settings**를 누릅니다.<br>**네모 2**: 맨 아래로 내려가 **Delete Database**를 누릅니다.

   ![DB 삭제 확인 창](img/cleanup-07-db-delete-confirm.jpg)

   ▲ **네모 1**: 따옴표 안의 DB 이름을 적습니다.<br>**네모 2**: 따옴표 안의 팀 이름을 화면에 나온 그대로 적습니다(사람마다 다릅니다).<br>**네모 3**: 되돌릴 수 없다는 확인에 체크합니다.<br>**네모 4**: **Delete Database**를 누릅니다.

2. **프로젝트 지우기**
   - 내 프로젝트 → **Settings** → **General** 맨 아래 **Delete Project**를 누릅니다.
   - 프로젝트 이름과 `delete my project`를 적고 **Delete Project**.

   ![프로젝트 설정의 삭제 단추](img/crop-cleanup-08-project-delete.jpg)

   ▲ **네모 1**: 프로젝트 **Settings**의 **General**입니다.<br>**네모 2**: 맨 아래로 내려가 **Delete Project**를 누릅니다.<br>바로 위의 **Pause Project**와 헷갈리지 않습니다.

   ![프로젝트 삭제 확인 창](img/cleanup-09-project-delete-confirm.jpg)

   ▲ **네모 1**: 따옴표 안의 내 프로젝트 이름을 적습니다.<br>**네모 2**: `delete my project`를 그대로 적습니다.<br>**네모 3**: **Delete Project**를 누릅니다.<br>되돌릴 수 없습니다.

**알아 둘 것**

- 수업에서는 무료 플랜(Vercel Hobby, Neon Free)을 썼습니다.  
  카드를 등록하지 않았다면 남겨 둬도 요금이 청구될 수단이 없습니다.
- 버튼 이름과 위치는 Vercel이 화면을 바꾸면 조금 다를 수 있습니다.
- 팀 프로젝트로 만든 Vercel 프로젝트와 DB도 같은 방법으로 정리합니다(배포 담당이 합니다).  
  팀 GitHub 저장소는 학교에 증빙으로 낸 결과물이라 지우지 않습니다(④).

### ② API 키 (꼭)

발표(1/15)가 끝나면 **발급한 곳에서 키를 삭제**합니다.  
키를 삭제하면 어디에 남아 있든 더는 쓸 수 없습니다.

> 과정에서 쓴 Gemini·Upstage 키는 `.env`와 서비스 화면(브라우저) 등 여러 곳에 붙여 넣었습니다.

| 키 | 삭제하는 곳 |
|---|---|
| Gemini | https://aistudio.google.com/apikey → 그 키 줄 오른쪽 끝의 **⋮** 메뉴에서 삭제 |
| Upstage | https://console.upstage.ai/api-keys → 그 키 줄 오른쪽 끝의 휴지통 → **Revoke key** |

Gemini 키는 키 이름을 누르면 나오는 창에서도 지울 수 있습니다.

![Gemini 키 세부정보 창](img/cleanup-03-gemini-delete.jpg)

▲ **빨간 네모**: **키 삭제**를 누르고, 다시 묻는 창에서 **Delete**를 누릅니다.<br>지운 키는 되살릴 수 없습니다.

![Upstage 키를 지우는 곳과 확인 창](img/cleanup-04-upstage-delete.jpg)

▲ **네모 1**: Upstage는 지울 키 줄 오른쪽 끝의 **휴지통**을 누릅니다.<br>**네모 2**: 창에 나온 키 이름이 맞는지 보고 **Revoke key**를 누릅니다.

계속 공부하려고 키를 남겨 둘 거라면, 새 키를 발급해 내 노트북의 `.env`에만 넣고 과정 중에 쓰던 키는 삭제합니다.

### ③ 과정에서 받은 실제 데이터 (꼭)

발표가 끝나면 지웁니다.  
실제 수집 데이터(`labs/data/power_daton/`)는 교육용으로 받은 것입니다([프로젝트 안내](project-guide.md)의 "데이터를 밖으로 내보낼 때의 규칙").

내 실습 서버는 과정이 끝나면 강사가 통째로 지웁니다.  
서버에서 내려받거나 내 노트북에 복사해 둔 것은 내가 지웁니다.

**주의**: `rm -rf 폴더`는 묻지 않고 폴더를 통째로 지우는 명령입니다.  
휴지통으로 가지 않아 되돌릴 수 없습니다.

- 아래 줄을 그대로 복사합니다.
- 폴더 이름을 바꿔야 하면 Enter를 누르기 전에 한 번 더 읽습니다.

```bash
rm -rf ~/dongui-2026-winter-ai-camp-student/labs/data/power_daton
rm -rf ~/team-project/labs/data/power_daton     # 팀 프로젝트 폴더에도 풀어 두었다면. 폴더 이름은 내 것으로
```

- 팀 프로젝트 폴더의 이름은 사람마다 다릅니다.  
  저장소를 만든 사람은 `~/team-project`, 받은 팀원은 `~/팀이름`입니다([프로젝트 안내](project-guide.md)의 'Gradio 화면으로 시연하는 길').
- 브라우저의 다운로드 폴더에 받은 `power_daton.zip`도 지웁니다.
- 두부, 다이캐스팅 사진(`tofu_daton`, `diecasting_daton`, `daton_raw`)을 내 노트북에 받았다면 그것도 지웁니다.
- 다른 곳에 복사해 둔 것(클라우드 드라이브, 메신저로 주고받은 파일)도 함께 지웁니다.
- 실제 데이터를 **내 노트북의 DB**에 넣었다면 `bash cleanup.sh --delete`도 꼭 합니다(3-1절).  
  끄기만 하면 DB의 데이터는 남습니다.

### ④ GitHub 저장소와 로그인 (원하면)

- `my-energy-service` 저장소는 **비공개**라 그대로 둬도 됩니다.
  - 지우려면 저장소 화면의 **Settings** → **General** 맨 아래 **Danger Zone** → **Delete this repository**.
- 팀 프로젝트 저장소는 지우지 않고 비공개인 채로 둡니다.  
  학교에 증빙으로 낸 결과물입니다.
- Vercel에 준 GitHub 권한을 거두려면 GitHub 오른쪽 위 프로필 → **Settings** → **Applications** → **Installed GitHub Apps** → Vercel 옆 **Configure** → **Uninstall**.
- 노트북의 GitHub 로그인을 지우려면 `gh auth logout`.

### ⑤ Kiro 로그아웃 (원하면)

과정용 계정입니다.  
노트북을 다른 사람과 같이 쓰거나 Kiro를 지울 거라면 로그아웃합니다.

| | 로그아웃 |
|---|---|
| Kiro IDE | 왼쪽 맨 아래 톱니바퀴 위의 **계정 아이콘** → **Sign Out** → 확인 창에서 한 번 더 **Sign Out** |
| Kiro CLI | `kiro-cli logout` |

---

## 3. 발표 뒤 원하는 만큼: 노트북에서 지우기

전부 원할 때만 합니다.  
계속 공부할 거라면 그대로 둬도 됩니다.

디스크가 모자랄 때는 큰 것부터 지웁니다.

| 무엇 | 크기 (점검 기기에서 잰 값) | 지우는 법 | 다시 필요하면 |
|---|---|---|---|
| Ollama 모델 (`gemma3:4b`, `bge-m3`) | 약 4.5GB | `ollama rm gemma3:4b`, `ollama rm bge-m3` | `bash setup.sh` |
| Docker 이미지·볼륨·빌드 캐시 | 약 4GB | `bash cleanup.sh --delete` | 3·4일차 절차를 다시 |
| 실습 환경 (`labs/.venv`) | 1.8GB | 실습 폴더를 지울 때 같이 (팀 프로젝트 폴더를 따로 받았다면 그 안에 하나 더 있습니다) | `bash setup.sh` |
| Python 패키지 캐시 (uv) | 1.7GB | `uv cache clean` | 자동으로 다시 받음 |
| 4일차 서비스의 `node_modules` | 폴더마다 0.5GB | 그 폴더를 삭제 | `npm install` |

지금 얼마나 차지하는지 직접 보려면:

```bash
ollama list                                   # 받아 둔 모델과 크기
docker system df                              # Docker 이미지·볼륨·캐시 (Docker Desktop이 켜져 있어야 함)
du -sh ~/dongui-2026-winter-ai-camp-student   # 실습 폴더 전체
```

### 3-1. Docker 데이터: 끄기만 해서는 지워지지 않습니다

Docker가 만드는 것은 세 가지입니다.

| 이름 | 무엇인가 | `docker compose down`(끄기)을 하면 |
|---|---|---|
| 컨테이너 | 이미지(상자)를 켠 것.<br>실행 중인 프로그램 (DB, 가짜 AWS) | **꺼집니다** |
| 볼륨 | 컨테이너를 꺼도 데이터가 남도록 따로 두는 저장 공간 (DB에 넣은 전력 데이터, 벡터) | **남습니다** |
| 이미지 | 프로그램을 통째로 담은 상자.<br>컨테이너를 켤 때마다 여기서 꺼내 씁니다 | **남습니다** |

`docker compose down`이나 `bash cleanup.sh`로 끈 뒤에도 볼륨과 이미지가 디스크에 남아 있습니다.  
매일 끌 때는 이것이 맞습니다(다음 날 데이터가 그대로 있어야 하니까요).

**수업 말고 다른 일에도 Docker를 쓰고 있다면 `--delete`를 쓰지 않습니다.**

- 쓰는 곳이 없는 이름 없는 볼륨과 캐시는 수업 것만 골라내지 못합니다.  
  다른 프로젝트의 것까지 지웁니다.
- 그 안에 데이터를 둔 프로젝트가 있으면 되돌릴 수 없습니다.
- 대신 끄기만 하고(`bash cleanup.sh`), 아래에 적은 수업용 볼륨과 이미지만 `docker volume rm 이름`, `docker rmi 이름`으로 지웁니다.

발표(1/15)가 끝나고 **지울 때는 아래 명령**을 씁니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
bash cleanup.sh --delete
```

- 무엇을 지울지 먼저 보여 주고 `지울까요? [y/N]` 하고 묻습니다.
  - `y`를 치고 Enter를 눌러야 지웁니다.
  - 그냥 Enter를 누르면 아무것도 지우지 않습니다.
- 지우는 것
  - **수업에서 만든** 볼륨: `day3_pgdata`, `day4_pgdata`, `floci-aws-ecr-registry-data`
  - **수업에서 만든** 이미지: `pgvector`, `floci`, `registry`, `power-predict`, Lambda 바탕 이미지, `hello-world`
  - 쓰는 곳이 없는 이름 없는 볼륨
  - 이미지를 만들 때 생긴 캐시
- 지우지 않는 것: 수업과 상관없는 내 Docker 이미지와 이름 있는 볼륨, 실습 폴더, 인터넷에 올린 것.
- 끝에 `수업용 Docker 컨테이너·볼륨·이미지를 모두 지웠습니다`가 나오면 된 것입니다.  
  직접 확인하려면 `docker volume ls` 와 `docker images` 를 봅니다.

> **Windows**: 지운 뒤에도 탐색기에 보이는 디스크 여유 공간은 바로 늘지 않습니다(Docker Desktop의 디스크 파일 크기가 그대로였습니다).
>
> - Docker Desktop을 계속 쓸 거라면 그 공간은 다음에 받는 이미지가 다시 씁니다.
> - 공간을 돌려받으려면 Docker Desktop을 제거합니다(3-4).

### 3-2. Ollama 모델

```bash
ollama list                      # 받아 둔 모델 보기
ollama rm gemma3:4b              # 지우기. 위 목록에 있는 이름만 (gemma3:1b, qwen3:4b 도 같은 식으로)
ollama rm bge-m3
```

### 3-3. 실습 폴더와 Python 환경

**지우기 전에**

- 내가 만든 파일(미니 프로젝트, 노트북에 적은 메모)이 있으면 먼저 다른 곳에 옮깁니다.
- 팀 프로젝트 폴더는 `git status`로 올리지 않은 것이 없는지 봅니다.
- 폴더를 지우면 그 안의 `.env`(API 키)도 함께 없어집니다.

```bash
rm -rf ~/dongui-2026-winter-ai-camp-student    # 실습 폴더 (.venv 포함)
rm -rf ~/my-energy-service                     # 4일차에 복사한 서비스 폴더 (GitHub에 올라가 있습니다)
rm -rf ~/team-project                          # 팀 프로젝트 폴더. 이름은 내 것으로 (GitHub 팀 저장소에 올린 뒤에)
uv cache clean                                 # 내려받아 둔 패키지 캐시
```

팀 프로젝트 폴더의 이름은 만든 길에 따라 다릅니다.

- Gradio 길로 저장소를 만든 사람: `~/team-project`
- 배포하는 길로 만든 사람: `~/team-service`
- 받은 팀원: `~/팀이름`

폴더를 지워도 GitHub의 팀 저장소는 그대로 남습니다.

### 3-4. 프로그램까지 지우기

| 프로그램 | 지우는 법 | 알아 둘 것 |
|---|---|---|
| Docker Desktop | Windows: 설정 → 앱 → 설치된 앱 → Docker Desktop → 제거.<br>macOS: Docker Desktop 창의 **Troubleshoot** → **Uninstall** 뒤 앱을 휴지통으로 | 안에 있던 컨테이너·이미지·볼륨이 **모두** 지워집니다 |
| Kiro IDE | Windows: 설정 → 앱 → 설치된 앱 → Kiro → 제거.<br>macOS: 응용 프로그램 폴더에서 휴지통으로 | |
| (macOS) Ollama | 응용 프로그램 폴더에서 휴지통으로, 모델까지 지우려면 `rm -rf ~/.ollama` | |
| (Windows) Ollama, uv, Node.js, AWS CLI, Kiro CLI | 아래 "수업용 Ubuntu를 통째로 지우기"로 한 번에 | Ubuntu 안에 설치된 것들입니다 |

**Windows: 수업용 Ubuntu를 통째로 지우기**

수업용으로 Ubuntu-24.04를 **새로 만든 경우에만** 합니다.  
전부터 쓰던 Ubuntu에서 실습했다면 하지 않습니다(내 다른 파일도 지워집니다).

```powershell
wsl -l -v                          # 이름 확인
wsl --unregister Ubuntu-24.04      # 그 Ubuntu 안의 모든 것을 지움. 되돌릴 수 없습니다
```

| 함께 지워지는 것 | 지워지지 않는 것 |
|---|---|
| 실습 폴더와 `.venv`, `~/my-energy-service`, 팀 프로젝트 폴더, `.env`의 키 | Docker Desktop과 그 안의 이미지·볼륨 (**먼저** `bash cleanup.sh --delete`) |
| Ollama와 모델, uv, Node.js, AWS CLI, Kiro CLI, `gh` | Kiro IDE (Windows 프로그램) |
| Ubuntu 안에 만든 내 파일 전부 | Windows 쪽에 저장한 파일 |

순서는 이렇습니다.

- ① 필요한 파일을 Windows 쪽으로 옮기기
- ② `bash cleanup.sh --delete`
- ③ `wsl --unregister`

---

## 4. 바꾼 설정 되돌리기

실습하려고 바꾼 설정입니다.  
해당하는 것만 봅니다.

| 바꾼 것 | 언제 바꿨나 | 되돌리는 법 |
|---|---|---|
| (Windows 11) **스마트 앱 컨트롤 끔** | 1일차, Kiro IDE를 쓰려고 | Windows 보안 → 앱 및 브라우저 컨트롤 → 스마트 앱 컨트롤 설정 → **켬**.<br>다시 켜면 Kiro IDE는 열리지 않습니다.<br>Kiro를 계속 쓸 거라면 끈 채로 둡니다 |
| Kiro의 **Restricted Mode 끔** | 1일차, 노트북을 Kiro로 열려고 | Kiro 설정(`Ctrl/Cmd + ,`)에서 `workspace trust` 검색 → **Security › Workspace › Trust: Enabled** 다시 체크 |
| (Windows) Kiro 터미널 기본값을 Ubuntu로 | 1일차 | 그대로 둬도 됩니다.<br>Ubuntu를 지웠다면 `Ctrl + Shift + P` → Terminal: Select Default Profile → PowerShell |
| (Windows) WSL 기본 배포판을 Ubuntu-24.04로 | 1일차, 전부터 WSL을 쓰던 사람만 | PowerShell에서 `wsl --set-default 원래_쓰던_이름` |
| Kiro에 MCP 서버 등록 | 1일차 | Kiro를 계속 쓰면 그대로.<br>빼려면 `kiro-cli mcp remove --name playwright --scope global` (`aws-knowledge`도 같은 식으로) |
| 예제 08의 MCP 서버나 Power를 Kiro에 등록 | 5일차, 해 본 사람만 | `kiro-cli mcp remove --name factory-energy --scope global`.<br>Power로 설치했으면 `kiro-cli powers uninstall factory-energy`.<br>실습 폴더를 지우기 전에 합니다 |
| 예제 09의 웹 검색 MCP 서버를 등록 | 5일차, 해 본 사람만 | `kiro-cli mcp remove --name web-search --scope global`. |
| Ollama가 내 사이트를 받아 주게 함(`OLLAMA_ORIGINS`) | 4일차, 배포한 사이트에서 Ollama를 써 본 사람만 | Windows(WSL2 터미널): `sudo rm /etc/systemd/system/ollama.service.d/origins.conf` → `sudo systemctl daemon-reload` → `sudo systemctl restart ollama`.<br>macOS: `launchctl unsetenv OLLAMA_ORIGINS` 뒤 Ollama를 껐다 켜기 |

- 스마트 앱 컨트롤 화면에서 **켬**을 고를 수 없으면(회색) Windows 업데이트를 한 뒤 다시 봅니다.
  - 그래도 회색이면 꺼 둔 채로 써도 됩니다.
  - Windows 보안(백신)은 따로 켜져 있습니다.

---

## 5. 다 했는지 확인

**수업이 끝날 때마다**

- [ ] `bash cleanup.sh --status` 의 "아직 켜져 있는 것"이 `없습니다`로 나옴 (Docker Desktop을 종료했다면 Docker 줄은 "꺼져 있어 볼 수 없습니다")

**발표(1/15)가 끝난 뒤**

- [ ] ① (고르기) Vercel 사이트와 DB를 남길지 지울지 정하고, 지운다면 DB → 프로젝트 순서로 지움. 실제 데이터로 배포한 DB는 꼭 지움
- [ ] ② (꼭) Gemini·Upstage 키 삭제
- [ ] ③ (꼭) 받은 실제 데이터 삭제 (실습 폴더, 팀 프로젝트 폴더, 내려받은 `power_daton.zip`)

**발표(1/15)가 끝난 뒤, 원하는 만큼**

- [ ] `bash cleanup.sh --delete` 가 "모두 지웠습니다"로 끝남
- [ ] 모델·실습 폴더·프로그램 중 지우기로 한 것을 지움
- [ ] 4절에서 해당하는 설정을 되돌림

## 지웠는데 다시 하고 싶으면

| 지운 것 | 다시 하는 법 |
|---|---|
| Docker 데이터 | Docker Desktop을 켜고, 3일차는 `cd day3 && docker compose up -d` 뒤 노트북 3-2부터 다시 실행.<br>4일차는 [`labs/day4/README.md`](../labs/day4/README.md) 3-1절을 처음부터 |
| 모델, 실습 환경 | `bash setup.sh` |
| 실습 폴더 | [세팅 가이드](setup-guide.md) 2단계부터 |
| 수업용 Ubuntu | [세팅 가이드](setup-guide.md) 1단계부터 |

