# 선택: 4일차 서비스(Vercel)로 이어 가기

**대부분의 팀은 이 글이 필요 없습니다.** 실습 서버에 배포하는 법은 [배포와 서버](../labs/project/deploy.md)에 있습니다.

4일차에 만든 서비스(화면과 API는 Vercel, 데이터는 Neon)를 팀 프로젝트로 키우고 싶은 팀만 봅니다.

| | 실습 서버에 배포 (권함) | Vercel로 이어 가기 |
|---|---|---|
| 시작 | `bash project/start.sh` | 아래 명령 |
| 언어 | Python | TypeScript |
| 예측 모델, 문서 검색 | 그 자리에서 됩니다 | 미리 계산해 DB에 넣어야 합니다 |
| 주소 | 서버가 켜져 있을 때만 | 늘 열려 있습니다 |
| 발표 뒤 | 서버와 함께 사라집니다 | 남습니다 |

`/team-topic` 같은 스킬과 점검은 `bash project/start.sh`로 만든 저장소에만 들어 있습니다.  
이 길에서도 규칙은 `AGENTS.md`(이미 있습니다)에 적습니다. Claude Code를 쓰면 같은 폴더에 `@AGENTS.md` 한 줄만 든 `CLAUDE.md`를 만듭니다.

## 저장소 만들기

예측 서버는 올리지 않습니다.  
4일차처럼 내 노트북 안에서만 돕니다.

```bash
cp -R ~/dongui-2026-winter-ai-camp-student/labs/day4/service ~/team-service &&
cd ~/team-service &&
git init -b main && git add . && git commit -m "시작" &&
gh repo create 팀이름 --private --source=. --push
```

`팀이름` 자리에는 영문·숫자·`-`만 씁니다(예: `team-a-energy`).  
중간에 멈추면 오류를 고친 뒤 **멈춘 줄부터** 칩니다.  
`cp` 줄을 다시 치면 폴더 안에 `service` 폴더가 하나 더 생깁니다.

이후는 [`labs/day4/README.md`](../labs/day4/README.md)의 1-2 ~ 1-3절(Vercel로 가져오기, 내 주소), 2절(DB 만들기, 다시 배포, 검사), 4-1 ~ 4-2절(LLM 키, 검사)과 같습니다.

내 노트북에서 띄워 보려면 설정 파일을 새 폴더로 복사합니다: `cp ~/my-energy-service/.env.local ~/team-service/`.  
그 뒤는 4일차 README 3-2절과 같습니다(폴더 이름만 `~/team-service`).

- **배포 담당을 한 명 정하고, 팀 저장소도 그 사람이 만듭니다.**
  - 위의 `gh repo create`를 배포 담당의 노트북에서 실행합니다.
  - Vercel은 저장소의 주인만 가져올 수 있어서, 다른 팀원이 만든 저장소는 초대를 받아도 배포 담당의 Vercel 목록에 나오지 않습니다.
  - Vercel 프로젝트와 DB도 그 사람 계정으로 만듭니다.
  - 팀원과 강사(`gnidoc327`)는 GitHub 저장소의 Settings → Collaborators에서 초대합니다([팀이 함께 고칠 때](project-guide.md#팀이-함께-고칠-때)).
- **배포는 배포 담당의 커밋으로만 됩니다.**
  - Vercel 무료(Hobby) 플랜은 비공개 저장소에서 계정 주인이 만든 커밋만 배포합니다.
  - Vercel 문서의 문장: "The Hobby Plan does not support collaboration for private repositories"
  - 팀원이 올린 변경을 배포하려면 배포 담당이 받아서 자기 이름으로 커밋을 하나 더 올립니다.
  - 순서: `git pull --no-rebase --no-edit` → `git commit --allow-empty -m "배포"` → `git push`.
  - 가운데 명령은 바뀐 파일이 없어도 기록을 하나 남깁니다.
  - 배포 담당 노트북의 `git config user.email`이 GitHub 계정 메일과 같아야 합니다.
- DB 주소와 API 키는 슬랙에 붙여 넣지 않습니다.
  - DB 주소는 배포 담당이 Neon을 연결하면 Vercel에 저절로 들어갑니다.
  - LLM 키는 Vercel에 넣지 않습니다. 쓰는 사람이 화면의 칸에 자기 키를 넣습니다.
  - 팀원은 각자 내 실습 서버의 DB(`docker compose`)와 내 키로 개발합니다.
- **실제 데이터로 배포할 때**: 템플릿의 `load_to_postgres.py`는 1시간 단위 값을 그대로 DB에 넣습니다.
  - 실제 데이터는 그렇게 올리지 않습니다.
  - 이 스크립트에서 **하루 단위로 묶은 표**를 만들어 넣습니다.
  - Kiro에게는 "데이톤 데이터를 설비·날짜별 합계로 묶어 daily 표로 넣어 줘"라고 시킵니다.
  - 시간별 그래프와 요일×시간 그래프처럼 1시간 단위 값이 필요한 화면은 수업용 데이터로 만듭니다.
- **배포한 사이트는 예측 서버를 부를 수 없습니다.**
  - 예측 서버는 내 노트북 안(`localhost`)에 있어서, 인터넷에 있는 Vercel에서는 보이지 않습니다(4일차에 본 것과 같습니다).
  - 그래서 템플릿의 '사용량 예측' 칸은 배포한 사이트에서 "예측 서버는 내 노트북에서만 동작합니다" 안내만 보여 줍니다.
  - 예측을 배포한 화면에 보여 주려면 **내 노트북에서 미리 예측해 DB 표로 넣습니다**(아래 표의 '모델로 예측' 줄).
  - 버튼을 눌러 그 자리에서 예측하는 모습은 발표 때 내 노트북에서 시연합니다.
- 예제(Python)의 계산을 템플릿(화면·API는 TypeScript)으로 옮길 때는 이렇게 나눕니다.

| 예제에서 하던 일 | 템플릿에서는 |
|---|---|
| 데이터를 읽어 집계 (하루 사용량, 설비별 합계, 경보 목록 등) | Python으로 미리 계산해 DB 표로 넣기 (`~/dongui-2026-winter-ai-camp-student/labs/day4/db/load_to_postgres.py`를 고쳐 표를 추가) → API는 조회만 |
| 모델로 예측 | 내 노트북에서 Python으로 **미리 예측해** DB 표로 넣기 (위 줄과 같은 방법: `load_to_postgres.py`에서 모델을 돌려 예측값 표를 추가. 모델 코드는 `~/dongui-2026-winter-ai-camp-student/labs/day4/lambda/train.py`와 예제 02에 있습니다) → API는 조회만.<br>실제 데이터로 예측했다면 하루 단위로 묶은 값만 넣습니다 |
| LLM에게 묻기 | 조회 함수를 `src/lib/power.ts`에 만들고 도구로 등록하기(`src/lib/chatTools.ts`, `agent.ts`, `ollama.ts`) → 챗봇이 필요할 때 부릅니다 |
| 화면 | Kiro에게 "이 API 결과를 그래프로 보여 줘" |

**팀 저장소(`~/team-service`)에는 화면과 API만 들어 있습니다.**  
위 표의 DB에 넣는 스크립트와 예측 서버 코드, 예제는 팀 저장소에 없습니다.  
각자의 실습 저장소(`~/dongui-2026-winter-ai-camp-student/labs/…`)에 있습니다.

그래서 이렇게 합니다.

- DB에 넣는 스크립트(`load_to_postgres.py`, 표 정의 `schema.sql`)와 예측 서버 코드는 팀 저장소가 아니라 **배포 담당의 실습 저장소**(`labs/day4/db`, `labs/day4/lambda`)에서 고칩니다.  
  이 파일들은 실습 저장소의 `common/`, `data/`, 가짜 AWS(Floci)에 올리는 스크립트(`deploy_floci.sh`)와 함께 돌기 때문에, 다른 폴더로 옮기면 실행되지 않습니다.
- 고친 파일은 팀 저장소의 `prep/` 폴더에 **복사해 올려 둡니다.**
  - 팀원은 그 파일을 자기 실습 저장소의 같은 자리에 덮어쓴 뒤 다시 실행합니다.
  - 그래야 팀원의 내 노트북 DB에도 같은 표가 생기고, README에 "따라 실행하는 법"을 적을 수 있습니다.
- Kiro에게 시킬 때는 팀 저장소 밖의 파일을 **전체 경로**로 적습니다.

```bash
# 배포 담당: 실습 저장소에서 고친 파일을 팀 저장소의 prep/ 에 복사해 올리기
mkdir -p ~/team-service/prep
cp ~/dongui-2026-winter-ai-camp-student/labs/day4/db/load_to_postgres.py ~/team-service/prep/
cp ~/dongui-2026-winter-ai-camp-student/labs/day4/db/schema.sql ~/team-service/prep/
cd ~/team-service && git add prep && git commit -m "DB에 넣는 스크립트" && git push

# 팀원: 팀 저장소를 받은 폴더에서 git pull --no-rebase --no-edit 한 뒤, 내 실습 저장소의 같은 자리에 덮어쓰고 다시 넣기
cp prep/load_to_postgres.py prep/schema.sql ~/dongui-2026-winter-ai-camp-student/labs/day4/db/
cd ~/dongui-2026-winter-ai-camp-student/labs && uv run python day4/db/load_to_postgres.py
```

배포용 DB에는 배포 담당이 같은 명령에 `--ask`를 붙여 다시 넣습니다(4일차 README 2-2절).  
예측 서버 코드(`labs/day4/lambda`의 `app.py`, `train.py`)를 고쳤다면 같은 방법으로 `prep/`에 올려 둡니다.

예측 서버는 노트북마다 따로 돕니다.  
그래서 팀원도 받은 파일을 같은 자리에 덮어쓴 뒤, labs 폴더에서 아래 두 명령을 차례로 실행해 내 노트북의 가짜 AWS에 다시 올립니다.

- `bash day4/lambda/deploy_floci.sh`: 예측 코드를 올립니다.
- `bash day4/lambda/update_model.sh`: 다시 학습한 모델을 올립니다.

Kiro에게는 이렇게 시킵니다.

> "~/dongui-2026-winter-ai-camp-student/labs/examples/03_anomaly/app.py의 detect 계산을 ~/dongui-2026-winter-ai-camp-student/labs/day4/db/load_to_postgres.py에서 미리 계산해 하루 단위 anomalies 표로 넣고, 이 폴더에는 /api/anomalies를 만들어 그 표를 조회하게 해 줘"

## 팀원이 받을 때

`gh repo clone 만든사람아이디/팀이름`으로 받고, 받은 폴더에서 `cp .env.example .env.local`로 설정 파일을 만들어 내 값을 넣은 뒤 `npm install`을 합니다.

- 넣을 값은 [4일차 README](../labs/day4/README.md) 3-2절에 있습니다.
- `.env.local`과 `node_modules`는 저장소에 올라가지 않습니다.
