# 파일 지도

어느 파일이 무슨 일을 하는지, 무엇을 고치려면 어디를 보면 되는지 적었습니다.  
사람도 읽고 AI도 읽습니다. **파일을 다 열지 말고, 여기서 찾은 것만 엽니다.**

## 값이 흐르는 길

1. `app.py`가 5초마다 설비 13대의 값을 만듭니다. 규칙은 `profile.json`에 있습니다.
2. 사람이 건드린 설비는 `control.py`가 값을 바꿉니다. 아무도 안 건드려도 가끔 `trouble.py`가 사고를 냅니다.
3. `detect.py`가 **값만 보고** 이상하면 경보를 울립니다.
4. `app.py`가 값을 파일(CSV)에 쌓고, 화면(`static/`)에 바로 보냅니다.
5. 따로 도는 `report.py`가 쌓인 파일을 읽다가, 이상이 이어지면 LLM에게 리포트를 쓰게 합니다.  
   `facts.py`가 숫자를 문장으로 만들어 주고, `writer.py`가 묻고 답을 검사합니다.
6. 리포트가 나오면 `app.py`가 읽어 화면의 종으로 보냅니다.

## 파일마다 하는 일

| 파일 | 하는 일 |
|---|---|
| `app.py` | 값 만들기, 파일에 쌓기, 화면에 보내기, 누른 것 받기 |
| `control.py` | 건드린 만큼 값 바꾸기, 그대로 두면 나빠지게 하기, 정답표 쓰기 |
| `trouble.py` | 20~30분에 하나씩 사고 내기 |
| `detect.py` | 값만 보고 이상 잡기, 정상 작업에서 범위 배우기 |
| `works.py` | 정상 작업의 기록과 배운 기준 적어 두기 |
| `report.py` | 리포트를 쓸 때를 정하고, 조치를 확인하기 |
| `facts.py` | LLM에게 줄 숫자를 계산해 문장으로 만들기 |
| `writer.py` | LLM에게 글을 시키고, 지어낸 숫자가 없는지 검사하기 |
| `playbook.md` | 대응 요령. LLM이 이것을 보고 쓴다. 고치면 리포트가 달라진다 |
| `score.py` | 정답표와 경보를 견줘 채점하기 |
| `profile.json` | 값을 만드는 규칙: 전압, 전류, 역률의 범위와 설비 이름 |
| `learn.py` | 실제 데이터에서 그 규칙을 배우기. 평소에는 돌릴 일이 없다 |
| `place.py` | 파일을 어디에 둘지 |
| `static/main.js` | 화면의 모든 것 잇기. 서버에서 온 값을 나눠 준다 |
| `static/hud.js`, `inbox.js` | 화면 위의 글과 단추, 경보 카드, 종과 알림판 |
| `static/index.html`, `style.css` | 화면의 뼈대와 색 |
| `static/machines.js`, `screens.js` | 설비 13대의 생김새와 움직임, 이름표와 현황판 |
| `static/hazards.js`, `fire.js` | 통나무, 전선, 전원 단추 같은 물건과 연기, 불 |
| `static/carry.js`, `sprinkler.js` | 상자 들고 던지기, 스프링클러 |
| `static/world.js`, `sky.js`, `player.js` | 건물과 풍경, 하늘, 걷기와 날기 |
| `static/kit.js` | 모양을 그리는 도구. 위의 파일들이 함께 쓴다 |
| `static/making.*` | 만든 기록 화면. 글과 숫자는 `making.json`, 모양은 `making.css`, 그리는 일은 `making.js`. 그림은 이 공장의 3D 장면을 오려 낸 것이다. 팀 폴더에는 들어가지 않는다 |
| `static/vendor/` | 남이 만든 3D 도구 [three.js](https://threejs.org) r188 (MIT). 고치지 않는다 |

## 이것을 바꾸려면

| 하고 싶은 것 | 고칠 곳 |
|---|---|
| 설비 이름 바꾸기 | `profile.json`의 `name` |
| 설비 빼기 | `profile.json`의 `equipment`에서 그 줄을 지운다 |
| 설비 더하기 | `profile.json`에 새 `id`와 이름, `static/machines.js`의 `SPEC`에 자리와 생김새, `facts.py`의 `WHAT`에 종류, `control.py`의 `OWN`에 사고 |
| 경보 기준 바꾸기 | `profile.json`의 범위, `detect.py`의 `SAFE`(안전 한계) |
| 사고가 나는 빈도 | `trouble.py`의 `EVERY` |
| 새 사고 만들기 | 값: `control.py`의 `PROPS`와 `OWN`. 그림: `static/hazards.js`의 `MAKE`와 `SPOT` |
| 그대로 두면 생기는 일의 시간 | `control.py`의 `LEFT` |
| 리포트의 말투와 칸 | `writer.py`의 `SYSTEM`, `ASK`, `SHAPES`. 칸을 더하면 `static/inbox.js`도 |
| 대응 요령 | `playbook.md`. 코드를 몰라도 고칠 수 있다 |
| 설비의 자리와 생김새 | `static/machines.js`의 `SPEC`(자리)과 `press`, `crusher` 같은 함수(생김새) |
| 단추, 색, 글자 | `static/index.html`, `style.css`, `hud.js`. '조치했어요'는 `inbox.js`, '과전류' 같은 이상의 이름은 `screens.js`와 `score.py`의 `KIND` |

## 떼어 쓰기 좋은 것

디지털트윈이 아니어도 가져다 쓸 수 있는 부분입니다.

| 하고 싶은 것 | 볼 곳 | 옮길 때 알아 둘 것 |
|---|---|---|
| 평소와 다르면 알리기 | `detect.py` | 혼자 돈다. `measure()`의 값 이름과 범위만 우리 것으로 바꾼다 |
| LLM이 숫자를 지어내지 못하게 하기 | `writer.py`의 `made_up()`, `tidy()` | 준 글에 없는 숫자가 나오면 다시 시킨다 |
| LLM이 멈춰도 화면이 비지 않게 하기 | `playbook.md`와 `writer.py`의 `Playbook` | 미리 적어 둔 글을 대신 보여 준다 |
| 잘 맞히는지 재기 | `score.py` | 무엇을 언제 일으켰는지 정답표가 있어야 한다 |
| 값이 바뀌는 대로 화면에 보내기 | `app.py`의 `/stream`, `main.js`의 `connect()` | Gradio에서는 `gr.Timer`, Streamlit에서는 `st.fragment(run_every=5)`가 쉽다 |
| 종 알림 | `static/inbox.js`, `style.css` | 직접 만든 웹 화면에서만 그대로 쓴다 |

## 고칠 때 지킬 것

- **탐지기(`detect.py`)와 리포트(`report.py`, `facts.py`, `writer.py`)에는 무엇을 건드렸는지 알려 주지 않습니다.** 알려 주면 짜고 하는 시연이 됩니다.
- 숫자는 코드가 계산합니다. LLM은 그 숫자를 옮겨 설명만 합니다.
- 누구나 보는 화면이라서, 서버로 온 요청을 한 번 더 검사합니다. 너무 잦은지는 `app.py`의 `Gate`가, 진짜 설비 번호인지는 `machine()`이, 값이 범위 안인지는 `control.py`의 `check()`가 봅니다.
- 화면 파일(`static/` 아래)을 고치면 브라우저를 새로 고침만 합니다.  
  나머지(`*.py`, `profile.json`, `playbook.md`)를 고치면 `Ctrl + C`로 껐다 켭니다.
