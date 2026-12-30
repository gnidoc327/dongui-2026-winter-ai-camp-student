# 팀 프로젝트 안내 (1/6 ~ 1/15)

5일차(1/5) 5·6교시와 프로젝트 기간 내내 보는 자료입니다.  
5교시 끝에 [시작하는 두 가지 길](#시작하는-두-가지-길)에서 하나를 골라 저장소를 만들고, 6교시에 [실제 데이터를 확인하고](#실제-데이터-받기) Specs를 시작합니다.

1/5에 어디까지 하면 되는지는 [1/5 끝날 때 팀이 가진 것](#15-끝날-때-팀이-가진-것)에 있습니다.

## 일정

| 날짜 | 할 일 |
|---|---|
| 1/5 (화) | 팀 구성, 주제 선정, Specs(요구사항) 작성 시작 |
| 1/6 (수) ~ 1/14 (목) | 팀별 온라인 프로젝트 |
| 1주차 중 1회 | Google Meet 피드백 (1시간, 팀당 약 10분): 주제·데이터·스펙 점검 |
| 2주차 중 1회 | Google Meet 피드백 (1시간, 팀당 약 10분): 데모·결과물 점검 |
| 1/15 (금) | 발표회 (시간과 방식은 과정을 주관하는 데이톤이 알립니다) |

시간표에는 "슬랙 허들"이라고 적혀 있지만, 여러 명이 함께 들어올 수 있게 Google Meet(브라우저로 들어가는 화상 회의)로 합니다.

강사가 날짜와 시간, 들어갈 주소를 슬랙으로 알립니다.  
그 1시간을 팀 수로 나눠 팀마다 10분쯤 씁니다.

### 권하는 순서

꼭 이대로 하지 않아도 됩니다.  
**작게라도 도는 것을 먼저 만들고, 그다음에 키우는** 순서만 지킵니다.

| 언제 | 할 일 | 이만큼 되면 다음으로 |
|---|---|---|
| 1/6 ~ 1/7 | 팀 저장소를 팀원 모두가 받기, 데이터가 있는지 확인하기, 고른 예제나 템플릿을 고치지 않고 켜 보기 | 팀원 모두의 노트북에서 화면이 열림 |
| 1/8 ~ 1/10 | 기본 틀 만들기([주제 10선](project-topics.md)의 '기본 틀'), 요구사항·설계 다듬기 | 버튼을 누르면 우리 주제의 결과가 나옴 |
| 1/11 ~ 1/12 | '키워 볼 방향'에서 하나만 골라 더하기, 실제 데이터로 확인하기 | 예제와 무엇이 다른지 한 문장으로 말할 수 있음 |
| 1/13 ~ 1/14 | 새 기능은 멈추고 README, 화면 캡처나 영상, 발표 자료 만들기 | 저장소를 새로 받은 팀원이 README만 보고 켤 수 있음 |

### 막히면 돌아갈 곳

프로젝트에서 새로 배워야 하는 것은 거의 없습니다.

5일 동안 한 것 가운데 어디였는지 찾아 그 자료를 다시 엽니다.  
노트북은 실습 저장소의 `labs/day1` ~ `labs/day5`에 있습니다.

| 하려는 것 | 돌아갈 곳 |
|---|---|
| 데이터 불러오기, 열 이름의 뜻 | 노트북 2-1 |
| 설비별·시간대별 그래프, 전기요금·탄소 계산 | 노트북 2-2 |
| 예측, 오차(MAE) 읽는 법 | 노트북 2-4 |
| 이상탐지, 얼마나 맞혔는지 채점하기 | 노트북 2-5 |
| LLM에게 묻기 / 정해진 모양(JSON)으로 답 받기, 도구 호출 | 노트북 2-3 / 2-6 |
| 문서를 찾아 답하기(RAG), 에이전트 | 노트북 3-3, 3-4·3-5 |
| 에이전트 여럿이 토론·협상하게 하기 | [예제 07](../labs/examples/07_agent_team/README.md) |
| 에이전트에게 인터넷 검색 붙이기 | [예제 09](../labs/examples/09_web_search/README.md) |
| Kiro에 내 도구 꽂기(MCP), 플러그인(Power) 만들기 | [예제 08](../labs/examples/08_factory_mcp/README.md) |
| 생산 기록과 잇기, 제품별 원가 | 노트북 5-2 |
| 파이썬 함수를 화면으로 | 노트북 3-5의 3절, [예제 01 ~ 07](../labs/examples/README.md)의 `app.py` |
| Kiro 규칙(Steering) / 자동 점검(Hooks) / 스펙(Specs) | 노트북 2-1의 0절 / 2-4의 7절 / [4일차 README 5절](../labs/day4/README.md#5-개인-미니-프로젝트-6교시) |
| GitHub에 올리기, 배포, DB | [4일차 README](../labs/day4/README.md) 1절·2절과 '문제 해결' 표 |
| 껐던 DB·가짜 AWS·벡터 DB 다시 켜기 | [정리 가이드](cleanup-guide.md) 1절의 '다시 켤 때' |
| LLM이 `429`로 멈춤, 키 넣기 | [세팅 가이드](setup-guide.md) 4-2의 ③·⑥ |

그래도 풀리지 않으면 오류 메시지를 통째로 복사해 Kiro에게 "이 오류가 왜 나는지 쉬운 말로 알려 주고 고쳐 줘"라고 묻습니다.  
30분 넘게 막히면 슬랙에 올립니다.

## 팀과 주제

- 한 팀에 4명 안팎으로 나눕니다(신청 인원으로는 5~6팀. 인원에 따라 조정).
- 주제는 [프로젝트 주제 10선](project-topics.md)에서 고르거나, 강사와 상의해 새로 정합니다.  
  같은 주제는 먼저 고른 팀이 우선입니다.
- 5일차에 본 **예제 프로젝트**(`labs/examples/`)에서 시작해도 됩니다.  
  그대로 내는 게 아니라 **무엇을 더 키웠는지**가 중요합니다.
- 예제는 앞에서 한 노트북을 화면으로 옮긴 것입니다.
  - 어느 노트북에서 온 것인지는 [예제 목록](../labs/examples/README.md)의 '배운 곳' 칸에 있습니다.
  - 에이전트 팀은 예제 07에 있고, RAG·증류·신경망을 붙이는 방법은 [주제 10선의 '3일차에 배운 것을 붙이려면'](project-topics.md#3일차에-배운-것을-붙이려면)에 있습니다.

## 데이터

| 데이터 | 위치 | 특징 |
|---|---|---|
| **실제 수집 데이터(데이톤 데이터). 프로젝트 기본** | `labs/data/power_daton/` | 실제 공장 계측 형식 그대로.<br>내 실습 서버에는 이미 들어 있습니다(아래 "실제 데이터 받기") |
| 수업용 생성 데이터 | `labs/data/power/` | 교대 근무·주말·공휴일 패턴과 정답이 있는 이상 구간을 넣어 만든 데이터.<br>기능이 잘 되는지 확인하는 데 씁니다 |
| 두부, 다이캐스팅 사진 (선택) | `labs/data/tofu_daton/`, `labs/data/diecasting_daton/` | 공장 불량 사진.<br>[이미지 과제](optional-vision.md)에 쓰는 법이 있습니다 |
| 생산량 (MES 예시) | `labs/data/power/production_daily.csv` | 원가 정산 주제용.<br>**수업용 전력 데이터에서 만든 값**이라 수업용 전력 데이터와 같이 씁니다 |

두 전력 데이터는 열 이름과 형식이 같습니다.  
`load_power("1h", source="daton")`처럼 `source`만 바꾸면 됩니다.

### 실제 데이터 받기

**내 실습 서버에는 이미 들어 있습니다. 받을 것이 없습니다.**  
터미널에서 잘 있는지만 봅니다.

```bash
ls data/power_daton     # power_1h.parquet  power_1min.parquet  power_5s_sample.parquet 세 개
uv run check.py         # 5단계에 "[OK] 데이톤 실제 데이터 1시간 (선택)"
```

예제 01을 켜고(`uv run python examples/01_dashboard/app.py`) **데이터** 칸을 "데이톤 실제 데이터"로 바꿔 봅니다.  
수업용 데이터와 무엇이 다른지는 아래 "실제 데이터에서 먼저 알아 둘 것"에 있습니다.

| 파일 | 담긴 것 | 크기 |
|---|---|---|
| `power_1h.parquet` | 5개월 전체, 1시간 평균 | 2MB |
| `power_1min.parquet` | 5개월 전체, 1분 평균 | 82MB |
| `power_5s_sample.parquet` | 5초 간격 그대로, 하루치(2025-03-03) | 5MB |

**보통은 1시간, 1분 파일로 충분합니다.**

#### 줄이지 않은 원본 (실습 서버에만)

원본은 `labs/data/raw/`에 따로 모아 두었습니다.  
폴더와 칸 이름의 뜻은 그 안의 `README.md`에 있습니다.

| 폴더 | 담긴 것 | 크기 |
|---|---|---|
| `raw/power/` | 전력 5초 간격, 5개월 전체(3,370만 줄) | 732MB |
| `raw/tofu/`, `raw/diecasting/` | 두부, 다이캐스팅 사진 원본([이미지 과제](optional-vision.md)) | 36GB |

- **이 폴더는 다른 곳에 복사하지 않습니다.** 서버 디스크가 모자라게 됩니다. 그 자리에서 읽기만 합니다.
- **전력 원본은 통째로 열지 않습니다.** 메모리를 8GB 가까이 써서 서버가 멈출 수 있습니다.  
  아래처럼 설비나 기간을 골라서 엽니다.

```python
import pandas as pd
from common.data import DATA

df = pd.read_parquet(DATA / "raw/power/power_5s_full.parquet",
                     filters=[("equipment", "==", "호이스트"), ("ts", ">=", pd.Timestamp("2025-04-01"))])
```

설비 이름은 `load_power("1h", source="daton").equipment.unique()`로 봅니다.

#### 지킬 것

- 파일을 과정 밖의 사람에게 넘기지 않습니다.  
  다른 드라이브, 메신저, 저장소에 올리지 않습니다.
- 내 실습 서버나 내 노트북 밖으로 내보낼 때는 아래 "데이터를 밖으로 내보낼 때의 규칙"을 따릅니다.
- Kiro와 Claude에게 이 폴더를 열어 보라고 시키지 않습니다.
- 내려받거나 다른 곳에 복사한 것은 발표가 끝나면 지웁니다([정리 가이드](cleanup-guide.md) 2절 ③).

#### WSL2나 내 노트북으로 하는 사람만: 링크로 받기

실제 데이터는 이 저장소에 들어 있지 않습니다.  
강사가 **슬랙 과정 채널**에 올린 링크에서 `power_daton.zip`(85MB) 하나를 받아 실습 폴더에 풉니다.

5분이면 됩니다.

**링크는 정해진 시간이 지나면 열리지 않으니 올라온 날 바로 받습니다.**  
링크도 과정 밖의 사람에게 넘기지 않습니다.

1. 슬랙 공지의 링크를 열어 `power_daton.zip`을 내려받습니다.  
   브라우저의 다운로드 폴더에 저장됩니다.
2. 터미널(Windows는 WSL2 터미널)에서 실습 폴더로 가서 `data/` 아래에 풉니다.  
   둘째·셋째 줄은 **내 컴퓨터에 맞는 한 줄만** 실행합니다.

   ```bash
   cd ~/dongui-2026-winter-ai-camp-student/labs
   uv run python -m zipfile -e ~/Downloads/power_daton.zip data/                 # macOS
   uv run python -m zipfile -e /mnt/c/Users/*/Downloads/power_daton.zip data/    # Windows (WSL2 터미널)
   ```

3. 위의 `ls`와 `check.py`로 잘 들어갔는지 확인합니다.

| 이렇게 나오면 | 이렇게 합니다 |
|---|---|
| `no matches found` 또는 `No such file` | 파일이 다른 곳에 받아졌거나 이름이 `power_daton (1).zip`처럼 바뀐 것입니다.<br>`ls ~/Downloads/power_daton*`(Windows는 `ls /mnt/c/Users/*/Downloads/power_daton*`)로 찾아, 나온 경로를 따옴표로 감싸 2번 명령에 넣습니다 |
| macOS에서 zip은 없고 `power_daton` 폴더만 있음 | Safari가 자동으로 푼 것입니다.<br>`mv ~/Downloads/power_daton data/` |
| `BadZipFile: File is not a zip file` | 받다가 끊긴 파일입니다.<br>`ls -lh ~/Downloads/power_daton*`(Windows는 `ls -lh /mnt/c/Users/*/Downloads/power_daton*`)로 크기를 봅니다.<br>85MB쯤이 아니면 다시 받습니다 |
| `ls data/power_daton`에 `power_daton` 폴더만 보임 | 폴더가 두 겹이 된 것입니다.<br>`mv data/power_daton/power_daton/* data/power_daton/` |
| 다 풀었는데 `ls data/power_daton`이 `No such file` | 명령 끝의 `data/`를 빼고 푼 것입니다.<br>labs 폴더에서 `mv power_daton data/`. |
| 링크를 누르면 `Request has expired`나 `AccessDenied`라는 글이 나옴 | 링크의 시간이 지난 것입니다.<br>슬랙에 적으면 강사가 새 링크를 올립니다 |

### 실제 데이터에서 먼저 알아 둘 것

강사가 실제 데이터를 1시간 단위로 줄여 살펴본 결과입니다.  
팀에서도 직접 확인해 보세요(예제 01 대시보드에서 데이터를 바꿔 보면 바로 보입니다).

| 확인한 것 | 결과 |
|---|---|
| 설비 13대의 평균 전력 | 모두 약 3.0kW (설비 사이 차이가 거의 없음) |
| 평균 역률 | 모든 설비가 약 92.5% |
| 시간대·요일·월별 평균 | 거의 같음 (낮과 밤, 평일과 주말의 차이가 안 보임) |
| 1시간 전·하루 전·1주 전 값과의 관계 | 거의 없음 (앞의 값으로 뒤의 값을 맞히기 어려움) |

그래서 **주제에 따라 쓰는 순서가 다릅니다.**

| 주제 | 실제 데이터로 | 권하는 순서 |
|---|---|---|
| 1 대시보드, 6 탄소 리포트 | 그래프와 집계는 그대로 됩니다 | 실제 데이터로 만들고(주제 1의 채팅은 답할 거리가 있는 수업용 데이터로), 수업용 데이터로 바꿔 화면이 어떻게 달라지는지 비교.<br>배포하는 길이라면 실제 데이터는 하루 단위로 묶어 올리고, 시간대별 그래프는 수업용 데이터로 그립니다(아래 규칙) |
| 2 예측 | 예측할 패턴이 거의 없습니다.<br>오차(MAE)가 작게 나와도 값이 거의 일정해서 그런 것이니, **꼭 "평균값으로 찍기"와 비교**합니다 | 수업용 데이터로 모델을 만들고, 실제 데이터에서는 Baseline(견줄 기준)과 차이가 나는지 확인 |
| 3 이상 출동 팀 | 정답표가 없고 경보가 거의 나오지 않습니다 | 수업용 데이터로 만들고(정답표로 채점), 실제 데이터에서는 경보가 몇 건 나오는지와 그 이유를 확인 |
| 4 MCP 서버, 5 절감 토론, 7 피크 협상, 9 Kiro Power, 10 전문가 팀 | 예제 07·08이 수업용 데이터로 돕니다.<br>실제 데이터는 설비·시간대 차이가 없어 에이전트가 찾을 것이 거의 없습니다 | 수업용 데이터로 만들고, 실제 데이터로 바꿨을 때 에이전트가 "차이가 없다"고 바르게 답하는지 확인(바꾸는 법은 [주제 10선 '붙일 때 알아 둘 것'](project-topics.md#3일차에-배운-것을-붙이려면)) |
| 8 원가 정산 | 생산량 데이터가 수업용 전력에서 만든 것이라 맞지 않습니다 | 수업용 데이터로 진행 |

> **실제 데이터에서 "차이가 없다, 패턴이 안 보인다"를 확인해 보여 주는 것도 결과물입니다.**  
> 발표의 "데이터에서 무엇을 발견했나"에 실제 데이터로 확인한 것을 꼭 넣습니다.  
> 안 보이는 것을 보인다고 하지 않는 것이 중요합니다.

### 데이터를 밖으로 내보낼 때의 규칙

데이톤 데이터는 교육용으로 받은 것입니다.

- **공개 저장소, 블로그, 슬랙 공개 채널, 배포 화면에 원본을 올리지 않습니다.**  
  팀 저장소는 비공개로 만들고, `labs/data/`는 처음부터 git에 올라가지 않게 되어 있습니다(`.gitignore`).
- 내 노트북 밖(배포용 DB, 배포한 화면, LLM)으로는 **하루 단위 이상으로 집계한 값만** 내보냅니다.  
  1분·1시간 단위 값을 그대로 올리지 않습니다.
- 여러 날을 평균 낸 시간대별 값(요일×시간 그래프)도 하루보다 잘게 나눈 값이라 내보내지 않습니다.  
  시간대별 그래프는 **내 노트북(Gradio 화면)에서는 실제 데이터로** 보고, **배포한 화면에서는 수업용 데이터로** 그립니다.
- **Kiro와 Claude도 클라우드 LLM입니다.**  
  코드를 짜게 하는 것은 괜찮지만, 실제 데이터 파일을 채팅에 붙이거나 내용을 보여 달라고 시키지 않습니다.
  - 예: "실제 데이터를 살펴봐 줘"라고 시키지 않습니다.
  - 실습 서버의 Kiro는 묻지 않고 바로 실행합니다. 시킨 뒤에는 막을 틈이 없습니다.
- 수업용 생성 데이터는 이런 제한이 없습니다.

## 결과물 (1/15까지)

결과물은 학교에 증빙으로 냅니다.

**꼭 내는 것은 팀 GitHub 저장소 링크 하나**입니다.  
공개된 웹사이트가 아니어도 되고, 웹 배포 링크는 선택입니다.

| 내는 것 | 무엇 |
|---|---|
| **필수: 팀 GitHub 저장소 링크** | 저장소 안에<br>① 코드<br>② README<br>③ **실행 화면 캡처 또는 시연 영상**이 있어야 합니다 |
| 선택: 웹 배포 링크 | Vercel 등에 배포한 주소.<br>배포하는 길로 간 팀만 냅니다 |

저장소에 갖출 것은 아래와 같습니다.

| 항목 | 기준 |
|---|---|
| 동작하는 화면 | 아래 **두 가지 길 중 하나**를 팀이 고릅니다.<br>① 4일차 템플릿으로 **배포한 서비스**(인터넷 주소)<br>② **Gradio 화면**을 내 노트북에서 띄워 발표 때 시연.<br>주제 4·9는 ②와 같은 방법으로 저장소를 만들고, 화면은 Gradio 대신 **Kiro가 우리 도구를 불러 답하는 화면**의 캡처나 영상으로 냅니다 |
| 저장소 | 팀 **비공개** GitHub 저장소.<br>다른 사람이 따라 실행할 수 있는 README(저장소 첫 화면에 보이는 설명 글. 쓰는 법은 표 아래) |
| 실행 화면 캡처 또는 시연 영상 | 주 기능이 보이는 화면 캡처 몇 장(3\~5장 정도)이나 짧은 시연 영상(1\~2분).<br>저장소의 `screenshots/` 폴더에 넣고 README에서 보이게 합니다(쓰는 법은 표 아래) |
| Kiro 활용 | Specs(요구사항·설계·작업 목록), Steering 규칙, Hooks 1개 이상 |
| 발표 자료 | 아래 '발표 양식' 참고 |

README는 저장소 맨 위 폴더의 `README.md` 파일입니다.  
Gradio 길은 실습 저장소의 README가 들어 있으니 팀 것으로 바꿔 씁니다.

다섯 가지만 있으면 됩니다.

- ① 누구의 어떤 문제를 푸는지 한 문장
- ② 켜는 명령
- ③ 쓴 데이터
- ④ 화면 캡처
- ⑤ 팀원과 맡은 일

Kiro에게 "이 폴더를 읽고 이 다섯 가지로 README 초안을 써 줘"라고 시킨 뒤, 적힌 명령을 직접 쳐서 맞는지 확인합니다.

더 보기: [README 정보 (GitHub 문서)](https://docs.github.com/ko/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes)

README에 화면 캡처를 넣는 줄은 이렇게 씁니다.  
괄호 안은 저장소에 올린 그림 파일의 위치입니다.

```markdown
![대시보드](screenshots/01-dashboard.png)
```

Kiro 활용의 Specs는 4일차에, Steering과 Hooks는 2일차에 `labs` 폴더에서 한 번씩 해 봤습니다.  
팀 저장소에는 새로 만듭니다.

- **Specs(만들기 전에 적는 요구사항·설계·작업 목록)**: 팀 폴더에서 `kiro-cli --v3`를 켜고, `/spec new 이름`을 친 뒤 주제 한 문장이나 요구사항 한 줄을 넣습니다.
  - 순서는 [4일차 README 5절](../labs/day4/README.md#5-개인-미니-프로젝트-6교시)에 있습니다.
  - 파일 세 개가 그 폴더의 `.kiro/specs/`에 생기고, `git push`하면 팀원도 같은 것을 봅니다.
  - 채팅으로만 이어서 시키면 앞에서 정한 것을 Kiro도 팀원도 놓치기 쉬워서, 먼저 글로 정해 둡니다.
  - 이렇게 일하는 방식을 요즘 '스펙 기반 개발'이라고 부릅니다.
  - 더 보기: [Kiro Specs 문서 (영어)](https://kiro.dev/docs/specs/)

- **Steering(Kiro가 늘 따르는 규칙 파일)**: Kiro를 켜는 팀 폴더의 `.kiro/steering/`에 팀 규칙 파일을 하나 만듭니다.
  - 만드는 법: 왼쪽 파일 목록에서 새 파일로 만듭니다(노트북 2-1의 0절).
  - 데이터 위치, 화면 문구, 하지 말 것을 적습니다.
  - Gradio 길은 수업 때처럼 팀 폴더의 `labs`에서 Kiro를 켭니다.
  - `labs/.kiro/steering/course.md`가 이미 있으니 그 옆에 팀 파일을 더합니다.
- **Hooks(파일이 저장되면 자동으로 돌리는 점검)**: Gradio 길은 `labs/.kiro/hooks/forecast-check.json`을 본떠 만듭니다(노트북 2-4의 7절).
  - 어떤 파일에 반응할지(`matcher`)와 돌릴 명령(`command`)을 팀 것으로 바꾸고 `"enabled": true`로 켭니다.
  - 무엇을 점검할지 떠오르지 않으면 "Kiro가 `app.py`를 고치면 오류 없이 불러와지는지 확인"처럼 작은 것이면 됩니다.
  - 배포하는 길은 본뜰 파일이 없습니다.
  - Kiro에게 "`.kiro/hooks/`에 무엇을 하면 무엇을 점검하는 Hook을 만들어 줘"라고 말로 시켜 만듭니다.
- **Hook 결과 보기**: Hook이 돈 결과는 Kiro 화면에 따로 나오지 않습니다.
  - 2일차의 `forecast_check.log`처럼 점검 결과를 파일로 남기게 하고 그 파일을 봅니다.

내는 방법과 주의할 점:

- 발표(1/15) 전까지 팀 저장소 링크를 슬랙 과정 채널에 올립니다.  
  배포했다면 배포 링크도 함께 올립니다.
- 비공개 저장소는 초대받은 사람만 열 수 있습니다.  
  강사의 GitHub 아이디 `gnidoc327`을 초대합니다(초대하는 곳은 아래 "팀이 함께 고칠 때" 1번).
- 영상 파일은 하나가 100MB를 넘으면 GitHub에 올라가지 않습니다.  
  짧게 찍거나 화면 캡처로 대신합니다.
- 실제 데이터로 띄운 화면의 캡처·영상은 비공개 저장소에만 넣습니다.  
  API 키와 DB 주소가 화면에 보이지 않게 찍습니다.

## 시작하는 두 가지 길

**고르는 기준**:

- 주소 하나로 누구나 열어 보게 하고 싶으면 ① 배포하는 길입니다.
  - 대신 예제(Python)의 계산을 템플릿(화면·API는 TypeScript)에 맞게 옮기는 일이 더 듭니다.
  - 모델의 예측도 배포한 화면에서는 그 자리에서 돌릴 수 없어, 미리 계산해 DB에 넣어 둡니다.
- 예제를 키우는 데 시간을 쓰고 싶으면 ② Gradio 화면입니다.  
  대신 화면은 발표 때 내 노트북에서만 열립니다.

### ① 배포하는 길 (4일차 템플릿)

화면과 API는 Vercel에, 데이터는 DB(Neon)에 올립니다.  
4일차에 한 번 해 본 길입니다.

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
  - 팀원은 GitHub 저장소의 Settings → Collaborators에서 초대합니다(아래 '팀이 함께 고칠 때').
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
  - 팀원은 각자 내 노트북의 DB(`docker compose`)와 내 키로 개발합니다.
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

### ② Gradio 화면으로 시연하는 길

예제 프로젝트처럼 Python과 Gradio로 만들고, 발표 때 내 노트북 화면을 공유해 시연합니다.  
Gradio는 파이썬 함수를 웹 화면으로 바꿔 주는 도구입니다(노트북 1-5 미션 C와 3-5에서 써 봤습니다).

예제는 `labs/common/`, `labs/examples/_shared.py`, `labs/data/`를 함께 씁니다.  
**`app.py` 파일만 복사하면 실행되지 않습니다.**

실습 저장소를 새로 받아 팀 저장소로 만듭니다.

```bash
cd ~ &&
git clone https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student.git team-project &&   # team-project 폴더로 새로 받기
cd team-project && rm -rf .git &&             # 수업 저장소의 기록을 떼어 내기 (꼭 team-project 안에서만)
git init -b main && git add . && git commit -m "시작" &&   # 우리 팀의 기록을 새로 시작
gh repo create 팀이름 --private --source=. --push &&   # 팀이름은 영문·숫자·- 로 (예: team-a-energy)
cd labs &&
cp ~/dongui-2026-winter-ai-camp-student/labs/.env .env &&   # 내 API 키 옮기기 (새 폴더에는 키가 없습니다)
NO_LAUNCH=1 bash setup.sh &&                 # 새 폴더에서 한 번 (패키지와 수업용 데이터 준비)
uv run python examples/03_anomaly/app.py  # 고칠 예제 실행
```

중간에 멈추면 오류를 고친 뒤 **멈춘 줄부터** 칩니다.  
처음부터 다시 붙여 넣지 않습니다.

| 이렇게 나오면 | 이렇게 합니다 |
|---|---|
| `destination path 'team-project' already exists` | 처음부터 다시 붙여 넣은 것입니다.<br>`cd ~/team-project`로 들어가 아직 안 한 줄부터 칩니다 |
| `Author identity unknown` | git에 내 이름과 메일이 없습니다.<br>[4일차 README '문제 해결'](../labs/day4/README.md#문제-해결) 표의 같은 줄대로 등록하고, `git commit -m "시작"`부터 칩니다 |
| `please run: gh auth login` | GitHub 로그인이 안 된 것입니다.<br>`gh auth login`을 하고, `gh repo create` 줄부터 칩니다 |
| `git push`에서 `No configured push destination` | GitHub에 아직 저장소를 안 만든 것입니다.<br>`~/team-project`에서 `gh repo create` 줄을 칩니다 |

- **API 키는 폴더마다 따로 읽습니다.**  
  실습 코드는 그 폴더의 `labs/.env`에서 키를 읽고, 이 파일은 git에 올라가지 않습니다.

  위의 `cp` 줄을 빼먹으면 `setup.sh`가 키가 빈 `.env`를 새로 만듭니다.  
  그러면 LLM을 쓰는 예제(04·06·07)는 오류 없이 로컬 모델로 답합니다.

  터미널에 `[안내] labs/.env 에 GEMINI_API_KEY 가 아직 없어 …`가 한 번 찍힙니다.  
  예제 06 화면 맨 위에 `LLM: ollama`라고 나옵니다.

  Gemini로 돌리려면 여기가 `LLM: gemini`인지 확인합니다.
- 팀원은 초대를 받은 뒤(아래 '팀이 함께 고칠 때') `gh repo clone 만든사람아이디/팀이름`으로 받습니다.
  - `만든사람아이디/`를 빼면 내 계정에서 찾다가 못 찾습니다.
  - 받은 뒤에는 `cd 팀이름/labs`로 들어가 위와 똑같이 `cp ~/dongui-2026-winter-ai-camp-student/labs/.env .env`로 내 키를 옮깁니다.
  - 그다음 `NO_LAUNCH=1 bash setup.sh`를 실행합니다.
- 실제 데이터는 각자 팀 폴더의 `labs/data/power_daton/`에 둡니다.
  - 팀 폴더의 `labs`에서 `cp -r ~/dongui-2026-winter-ai-camp-student/labs/data/power_daton data/`를 칩니다.
  - 내 노트북에 아직 안 받은 사람은 위 "링크로 받기"의 2번에서 `cd`할 폴더만 팀 폴더의 `labs`로 바꿉니다.
  - 이 폴더는 git에 올라가지 않습니다.
- Gradio의 공개 링크 기능(`share=True`)은 쓰지 않습니다.  
  내 노트북의 데이터가 인터넷으로 열립니다.
- 쓰지 않는 일차 폴더(`day1` ~ `day5`)는 지워도 됩니다.
  - RAG를 붙일 팀은 `day3/`를 남깁니다. 문서 검색에 쓰는 벡터 DB를 켜는 파일이 거기 있습니다.
  - `common/`, `examples/_shared.py`, `tools/`, `pyproject.toml`, `uv.lock`, `setup.sh`는 남겨 둡니다.

### LLM을 얼마나 쓸 수 있나 (두 길 공통)

기본은 **Gemini 무료 등급**입니다.

1분에 15번, 하루에 500번까지 보낼 수 있습니다(2026-12-22에 본 값, 바뀔 수 있음).  
5일 실습 전체를 하루에 5번쯤 돌릴 양입니다.

내가 쓴 양은 [AI Studio의 비율 제한 화면](https://aistudio.google.com/rate-limit)에 나옵니다.  
하루 한도는 날마다 한국 시각 오후 5시에 다시 찹니다.

- 예제 04는 리포트 한 장에 1번, 예제 06은 질문 하나에 3번쯤, 예제 07은 6~15번쯤 LLM을 부릅니다.  
  예제 06에 1분에 다섯 번 넘게 물으면 잠깐 멈출 수 있습니다.
- 각자 자기 키로 개발합니다.
  - 배포한 서비스도 여는 사람이 화면에 자기 키를 넣어 씁니다.
  - 발표할 때는 발표할 컴퓨터의 브라우저에 미리 키를 넣어 두고, 끝나면 **키 지우기**를 누릅니다.
- 화면을 고치는 동안에는 로컬 모델로 돌리고, 마지막 확인과 시연만 Gemini로 하면 한도를 아낍니다.
  - 로컬 모델로 바꾸기: `LLM_PROVIDER=ollama`
  - 서비스 화면에서는 챗봇 위의 Ollama를 누르면 됩니다. 넣어 둔 키는 남습니다.
- **한도가 찼으면 Kiro가 대신 답하게 할 수 있습니다.**  
  내가 로그인한 구독을 코드에서 부르는 방법입니다: [Kiro를 LLM처럼 쓰기](cli-llm-guide.md)
- 카드는 어디에도 등록하지 않습니다.  
  하루 한도를 몇 번 돌릴 양으로 바꾸는 표는 [세팅 가이드 4-2](setup-guide.md)의 "얼마나 쓸 수 있나요"에 있습니다.

### 팀이 함께 고칠 때 (두 길 공통)

4일차에는 혼자 올리기만 했습니다.  
여럿이 한 저장소를 고칠 때는 **받기 → 고치기 → 올리기** 순서를 지킵니다.

1. 저장소를 만든 사람이 팀원을 초대합니다.
   - GitHub 저장소 화면의 **Settings → Collaborators → Add people**에서 팀원의 GitHub 아이디를 넣고 **Add to repository**를 누릅니다.
   - 팀원은 메일이나 GitHub 알림으로 온 초대를 수락합니다.

   ![팀원을 초대하는 곳](../labs/day4/img/crop-github-01-collaborators.jpg)

   ▲ **네모 1**: 저장소 화면 위쪽의 **Settings**를 누릅니다.<br>**네모 2**: 왼쪽의 **Collaborators**를 누릅니다.<br>**네모 3**: **Add people**을 누릅니다.

   ![팀원의 아이디를 넣는 창](../labs/day4/img/github-02-add-people.jpg)

   ▲ **네모 1**: 팀원의 GitHub 아이디를 넣고, 나온 목록에서 그 사람을 고릅니다.<br>**네모 2**: **Add to repository**를 누릅니다.<br>사람을 고르기 전에는 흐리게 보입니다.
2. 팀원은 `gh repo clone 만든사람아이디/팀이름`으로 받습니다.  
   `Could not resolve to a Repository`가 나오면 초대를 아직 수락하지 않았거나 이름을 잘못 적은 것입니다.  
   배포하는 길이면 받은 폴더에서 `cp .env.example .env.local`로 설정 파일을 만들어 내 값을 넣고 `npm install`을 합니다.
   - 넣을 값은 4일차 README 3-2절에 있습니다.
   - `.env.local`과 `node_modules`는 저장소에 올라가지 않습니다.
3. 고치기 전에 `git pull --no-rebase --no-edit`로 팀원이 올린 것을 먼저 받습니다.  
   뒤의 두 낱말은 내가 커밋해 둔 것과 팀원 것을 합치라는 뜻입니다.

   - 두 낱말을 빼고 `git pull`만 치면 `Need to specify how to reconcile divergent branches`로 멈출 때가 있습니다.
   - `Your local changes ... would be overwritten`이 나오면 내가 고치고 커밋하지 않은 것이 있는 것입니다.  
     `git add . && git commit -m "바꾼 내용"`을 먼저 하고 다시 받습니다.
   - `CONFLICT`가 나오면 아래 5번처럼 풉니다.
4. 고친 뒤 `git add . && git commit -m "바꾼 내용" && git push`로 올립니다.
5. `git push`가 `rejected`로 거절되면 그 사이에 팀원이 먼저 올린 것입니다.  
   `git pull --no-rebase --no-edit`로 받아 합친 뒤 다시 `git push` 합니다.

   - `CONFLICT`(충돌)가 나오면 같은 파일의 같은 곳을 둘이 고친 것입니다.  
     그 파일을 열면 `<<<<<<<`와 `>>>>>>>` 사이에 두 사람 것이 나란히 들어 있습니다.
   - 어느 쪽을 남길지는 고친 두 사람이 정합니다.
   - Kiro에게 "충돌을 풀어 줘. 이 부분은 ○○ 것을 남겨 줘"라고 시킵니다.
   - 파일에 `<<<<<<<`, `=======`, `>>>>>>>` 줄이 하나도 없는지 봅니다.  
     남은 채로 올리면 팀원 모두 `SyntaxError`로 멈춥니다.
   - `git add . && git commit -m "충돌 풀기" && git push`로 올립니다.
   - `you have unmerged files`가 나오면 아직 충돌을 다 풀고 커밋하지 않은 것입니다.
   - 풀다가 엉켰으면 `git merge --abort`를 칩니다.  
     받기 전으로 돌아가고, 내가 커밋한 것은 남습니다.
   - 어려우면 화면 캡처와 함께 슬랙에 올립니다.

   더 보기: [병합 충돌 해결 (GitHub 문서)](https://docs.github.com/ko/pull-requests/how-tos/merge-and-close-pull-requests/resolving-a-merge-conflict-using-the-command-line)
6. 같은 파일을 동시에 고치지 않게, 역할별로 맡을 파일을 나눠 둡니다.

## 발표 양식 (참고)

1/15 발표회의 시간과 방식은 과정을 주관하는 데이톤이 알립니다.  
발표 자료에는 아래 순서로 담으면 됩니다.

1. 누구의 어떤 문제를 풀었나
2. 데이터에서 무엇을 발견했나 (실제 데이터로 확인한 것, 안 된 것 포함)
3. 데모 (배포한 서비스 또는 Gradio 화면)
4. 예제에서 무엇을 더 키웠나
5. Kiro를 어떻게 썼나 (Specs, Steering, Hooks. MCP나 Powers를 썼다면 그것도)
6. 다음에 한다면

## 일하는 방식

- 매일 짧게라도 팀 슬랙에 진행 상황을 남깁니다(무엇을 했고, 막힌 것은 무엇인지).
- 막히면 위의 [막히면 돌아갈 곳](#막히면-돌아갈-곳)을 먼저 보고, 그래도 안 되면 혼자 오래 붙잡지 말고 **화면 캡처와 함께** 슬랙 `#2026_동계_동의대_교육` 채널이나 `강사_김한성` DM으로 질문합니다.
- Kiro 크레딧을 아낍니다: 파일을 짚어서(맨 뒤에 `@파일`) 한 번에 구체적으로 시키고, 주제가 바뀌면 새 대화로.  
  남은 양은 `/usage`로 봅니다([Kiro 가이드 7절](kiro-setup-guide.md#7-크레딧-아껴-쓰기)).  
  실습 서버의 Kiro는 최신 Sonnet과 effort `xhigh`로 맞춰 두었고, `auto`보다 크레딧이 두 배 남짓 듭니다.  
  작은 일을 시킬 때는 `/model`에서 `auto`로 바꿔도 됩니다.
- API 키는 노트북·예제에서는 `.env`에만, 배포한 서비스에서는 화면의 칸에만 넣습니다(내 브라우저에만 저장됩니다).  
  **GitHub에 키가 올라가면 바로 키를 폐기(발급한 곳에서 삭제)하고 새로 발급**합니다.

## 1/5 끝날 때 팀이 가진 것

- 팀 이름, 팀원 역할 (배포하는 길이면 배포 담당 한 명)
- 주제 한 문장: "○○가 △△ 할 때 □□ 문제를 푼다".  
  예: "공장 관리자가 월말 정산을 할 때, 어느 제품이 전기를 많이 먹는지 모르는 문제를 푼다"
- 어느 길로 갈지(배포 / Gradio)와 팀 비공개 저장소
- Kiro Specs 요구사항 초안: 4일차에 쓴 EARS 형식(`WHEN 조건 THE SYSTEM SHALL 동작` 한 줄 틀)으로 3~5줄.
  - 예: `WHEN 사용자가 월을 고르면 THE SYSTEM SHALL 제품별 개당 전기 원가를 표로 보여 준다`.
  - 팀 폴더에서 `kiro-cli --v3`를 켜고, `/spec new 이름`을 친 뒤 주제 한 문장을 넣어 시작합니다(4일차 README 5절과 같은 방법).
  - 6교시에는 `requirements.md`가 생기는 데까지면 됩니다

## 발표가 끝난 뒤

발표 전에는 아무것도 지우지 않습니다.  
발표가 끝나면 [정리 가이드](cleanup-guide.md) 2절의 ① ~ ③을 위에서부터 합니다.

- **① 고르기**: Vercel 사이트와 DB를 남길지 지울지
  - 실제 데이터로 배포했다면 DB는 꼭 지웁니다.
  - 팀 프로젝트로 만든 것은 배포 담당이 합니다.
- **② 꼭**: Gemini·Upstage 키 삭제
- **③ 꼭**: 받은 실제 데이터 삭제
  - 실습 폴더와 팀 프로젝트 폴더의 `labs/data/power_daton/` 둘 다
  - 내려받은 `power_daton.zip`, 복사본도
  - 내 노트북 DB에 넣었다면 `bash cleanup.sh --delete`도 꼭
- **원하면**: 내 노트북의 Docker 데이터(`bash cleanup.sh --delete`), 모델, 실습 폴더와 팀 프로젝트 폴더 (정리 가이드 3절)
- 팀 GitHub 저장소는 지우지 않습니다.  
  학교에 증빙으로 낸 결과물이라 비공개인 채로 둡니다.
