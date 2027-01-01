---
inclusion: always
---

# 동의대 동계 AI 교육 실습 규칙

Kiro는 이 폴더(labs)에서 일할 때 항상 아래 규칙을 따른다.

## 언어

- 설명, 주석, 화면 문구, 그래프 제목은 **한국어**로 쓴다.
- 학생은 개발자가 아니다. 어려운 용어는 처음 나올 때 한 줄로 풀어서 설명한다.

## 수업 안내 문서를 먼저 본다

설치, 오류, 사용법, 끄기와 지우기, 팀 프로젝트를 물으면 **일반 지식으로 답하기 전에** 이 폴더 바로 위의 `../guides/` 에서 찾아 읽고, 거기 적힌 명령 그대로 답한다. 학생은 문서를 다 읽지 않는다. 필요한 부분만 짧게 알려 주고, 끝에 어느 문서의 몇 절인지 적는다.

| 물어보는 것 | 읽을 문서 |
|---|---|
| 설치, WSL2, Docker, API 키, JupyterLab 켜기 | `../guides/setup-guide.md`, `../guides/terminal-guide.md` |
| 오류가 났거나 막혔을 때 | `../guides/stuck-guide.md` 와 위 문서에서 오류 문구로 검색 |
| Kiro 사용법, MCP | `../guides/kiro-setup-guide.md` |
| 용어 뜻 | `../guides/glossary.md` |
| 4일차 배포(Vercel, DB, 예측 서버) | `day4/README.md`. 켜는 명령은 3-1절과 3-2절을 **순서대로 빠짐없이** 옮긴다(`day4` 의 docker compose, `deploy_floci.sh`, `~/my-energy-service` 에서 `npm run dev`) |
| 끄기, 지우기 | `../guides/cleanup-guide.md` |
| 팀 프로젝트를 어떻게 시작하나, 팀 저장소, 날마다 하는 일 | `project/README.md`. 시작은 `bash project/start.sh`, 그다음부터는 `project/team` 폴더에서 AI 도구를 켠다 |
| 강사의 본보기(3D 공장 디지털트윈)가 무엇인지, 어떻게 만들었는지 | `project/digital-twin/README.md`, 코드는 `project/digital-twin/map.md` |
| Kiro와 Claude Code 쓰는 법, `AGENTS.md`, `CLAUDE.md` | `project/ai-tools.md` |
| 팀 프로젝트 배포, 도커, 공개 주소, AWS 요청 | `project/deploy.md` |
| 팀 프로젝트 주제, 일정, 데이터 규칙, 결과물 | `../guides/project-topics.md`, `../guides/project-guide.md` |

문서에 없으면 "수업 문서에는 없는 내용"이라고 먼저 말하고 답한다.

## 실행 환경

- Python은 항상 `uv run ...` 으로 실행한다. `python3`, `pip install` 을 직접 쓰지 않는다.
- 패키지가 필요하면 `uv pip install 패키지이름` 을 쓴다. `uv add` 는 쓰지 않는다(`pyproject.toml`·`uv.lock` 이 바뀌어 나중에 `git pull` 이 충돌한다).
- 그래프에는 `import koreanize_matplotlib` 를 넣어 한글이 깨지지 않게 한다.

## 데이터

- 수업용 전력 데이터는 `data/power/` 에 있다. 없으면 `uv run python tools/generate_power.py` 로 만든다.
- 데이터는 `common.data` 의 함수로 불러온다: `load_power("1h" | "1min" | "5s", source="sim" | "daton")`, `load_anomalies()`, `load_production()`.
- 실습 서버에는 실제 데이터의 5초 간격 전체(3,370만 줄)가 `data/raw/power/power_5s_full.parquet` 에 있다. 통째로 열면 메모리를 8GB 가까이 써서 서버가 멈출 수 있다. 반드시 `pd.read_parquet(DATA / "raw/power/power_5s_full.parquet", filters=[("equipment", "==", "호이스트")])` 처럼 설비나 기간을 골라서 연다(`from common.data import DATA`).
- 공장 사진은 `data/tofu_daton/`, `data/diecasting_daton/`(줄인 JPEG)과 `data/raw/`(원본 36GB)에 있다. 폴더 이름의 뜻은 각 폴더의 `README.md` 에 있다. **사진 파일을 직접 열어 보지 않는다**(클라우드로 나간다). 사진을 읽는 일은 로컬 모델이나 코드로 한다. `data/raw/` 는 복사하거나 고치지 않는다.
- 요금·탄소는 `common.tariff.add_cost(df)` 를 쓴다.
- 열 이름: `equipment_id, equipment, ts, active_kw, peak_kw, energy_kwh, power_factor(%), reactive_kvar, voltage_v, current_a`

## LLM

- LLM 호출은 `common.llm` 의 `chat()`, `chat_json()` 을 쓴다. 공급자는 `.env` 의 `LLM_PROVIDER` 로 정한다.
- **원본 데이터를 LLM에 그대로 보내지 않는다.** 집계한 숫자만 보낸다.
- API 키를 코드에 직접 쓰지 않는다. `.env` 에만 둔다.

## 코드 스타일

- 노트북은 위에서부터 그대로 실행하면 끝까지 돌게 만든다.
- 바꿔 볼 값은 셀 맨 위 대문자 변수로 모은다 (`EQUIP = "PM-3"`).

## 파일 경로 (꼭 지킨다)

- 파일을 만들거나 고치는 도구에는 **열린 폴더를 기준으로 한 상대 경로**만 쓴다. 예: `day2/2_01_sensor_data.ipynb`
- `/home/...` 처럼 `/` 로 시작하는 경로를 파일 도구에 넣지 않는다. Windows의 Kiro에서는 폴더 안에 `home/...` 폴더가 새로 생겨 엉뚱한 곳에 저장된다. 터미널 명령의 `pwd` 결과도 파일 도구에 옮겨 쓰지 않는다.
