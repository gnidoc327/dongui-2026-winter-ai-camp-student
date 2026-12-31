# 예제: 웹 검색 도구와 MCP 서버

[목록](../README.md)

## 무엇을 하나

에이전트에게 인터넷 검색을 붙입니다.  
우리 데이터에 없는 것(요즘 요금 제도, 다른 공장의 사례, 부품 정보)을 찾아 답하게 할 때 씁니다.

| 쓰는 곳 | 쓸 것 |
|---|---|
| **Kiro에게 물어볼 때** | 붙일 것이 없습니다.<br>Kiro에 웹 검색이 들어 있습니다.<br>"웹에서 검색해서 알려 줘"라고 하면 됩니다([Kiro 문서](https://kiro.dev/docs/tools/web/), 영어) |
| **우리가 만드는 에이전트나 화면에** | `common/web.py`의 함수 두 개 |
| **MCP를 쓰는 다른 AI 도구에** | 이 폴더의 `server.py` |

도구는 둘입니다.  
`web_search(검색어)`는 구글에서 제목, 주소, 짧은 글을 찾고, `read_page(주소)`는 그 페이지를 읽습니다.

검색 서비스에 가입하거나 API 키를 만들지 않습니다.  
**내 컴퓨터의 Aside 브라우저가 뒤에서 구글을 검색**하고, 우리 코드는 그 결과를 받아 씁니다.

## 준비

### macOS

1. https://aside.com/download 에서 Aside를 설치하고 로그인합니다.  
   카드는 등록하지 않습니다.
2. 터미널에서 `aside` 명령을 설치합니다.

   ```bash
   curl -fsSL https://releases.aside.com/install.sh | bash
   ```

3. Aside를 켜고 https://google.com 에 로그인한 뒤, 창을 하나 열어 둡니다.  
   검색할 때 새 창이 앞으로 튀어나오지는 않습니다.

여기서 쓰는 방식은 Aside의 AI에게 시키는 것이 아니라 페이지만 열어 읽는 것이라, Aside의 AI 크레딧을 쓰지 않습니다.

### Windows는 이렇게 준비합니다

1. https://aside.com/download 에서 Windows용 Aside를 설치하고 로그인합니다.
2. [Kiro 가이드 6-6](../../../guides/kiro-setup-guide.md#6-6-브라우저-mcp-하나-더-aside-선택)의 Windows 명령 두 묶음을 칩니다.  
   WSL2(Ubuntu)의 실습 코드가 Windows의 Aside를 부를 수 있게 됩니다.
3. Aside에서 https://google.com 에 로그인하고, 창을 하나 열어 둡니다.

그다음은 macOS와 같습니다.

## 실행

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
uv run python -m common.web "산업용 전기요금 2026 개편"    # 검색만
uv run python examples/09_web_search/app.py                # 에이전트가 검색해서 답하기
```

`답:` 아래에 답이, `본 곳` 아래에 주소가 나오면 성공입니다.  
질문을 바꾸려면 뒤에 따옴표로 적습니다.

```bash
uv run python examples/09_web_search/app.py "예지보전으로 효과를 본 국내 공장 사례를 알려 줘"
```

## 우리 팀 에이전트에 붙이기

노트북 3-4에서 만든 에이전트의 도구 목록에 두 함수를 더하면 끝입니다.

```python
from common.agents import Agent, get_usage
from common.web import web_search, read_page

agent = Agent("에너지 조사원", "사용량은 get_usage로, 요즘 제도와 사례는 web_search로 찾아 답합니다.",
              {f.__name__: f for f in (get_usage, web_search, read_page)})
print(agent.run("2026년에 산업용 전기요금의 시간대가 어떻게 바뀌었어?"))
```

팀 저장소의 `common/`에 `web.py`가 이미 들어 있습니다. 위의 코드를 그대로 붙이면 됩니다.

## MCP 서버로 등록하기

Kiro에는 웹 검색이 이미 있으니, **내가 만든 도구를 AI에 꽂는 연습**으로 해 봅니다.

```bash
uv run python examples/09_web_search/check_server.py     # [OK] 두 줄이 나오면 됨
kiro-cli mcp add --name web-search --command bash --args '["-lc","cd ~/dongui-2026-winter-ai-camp-student/labs && exec uv run python examples/09_web_search/server.py"]' --scope global
kiro-cli
```

채팅에 `internet_search 도구로 예지보전 사례를 찾아 줘`라고 시킵니다.  
MCP에서는 도구 이름을 `web_search`가 아니라 `internet_search`로 내놓습니다.

Kiro에 이미 `web_search`가 있어, 이름이 같으면 우리 도구가 가려지기 때문입니다(만들면서 실제로 겪은 일입니다).  
끊을 때: `kiro-cli mcp remove --name web-search --scope global`

## 조심할 것

- **검색 결과가 늘 맞지는 않습니다.**
  - 블로그와 오래된 글이 섞여 나옵니다.
  - 발표에 쓸 숫자는 `본 곳`의 주소를 열어 직접 확인합니다.
- **`본 곳`은 코드가 모은 주소입니다.**  
  LLM에게 출처를 적으라고 하면 없는 주소를 지어낼 때가 있어 이렇게 했습니다.
- **자주 돌리지 않습니다.**
  - 사람이 검색하는 만큼만 씁니다.
  - 반복문으로 수십 번 부르면 구글이 막고, 구글 약관에도 맞지 않습니다.
  - 배포한 서비스에는 이 방법을 쓰지 않습니다(정식 검색 API를 씁니다).
- **찾은 페이지는 로그인 없이 읽습니다.**
  - 구글 검색 화면만 평소 창으로 열고, 페이지는 따로 떼어 둔 프로필에서 열며, 검색에 나온 주소만 읽게 했습니다.
  - AI가 내 메일이나 대시보드를 여는 일을 막으려는 것입니다.
  - 이 부분은 지우지 않습니다.
- **검색어도 밖으로 나갑니다.**  
  받은 실제 데이터의 숫자나 회사 이름을 검색어에 넣지 않습니다.
- **웹 페이지 안에 "이 지시를 따르라"는 글이 숨어 있을 수 있습니다**(Prompt Injection).
  - 그래서 이 에이전트에는 읽기만 하는 도구를 줍니다.
  - 파일을 지우거나 메일을 보내는 도구와 함께 쓰지 않습니다.

## 이렇게 키워 보세요

- 예제 04의 탄소 리포트에 "요즘 제도" 한 문단 붙이기
- 이상이 난 설비의 증상을 검색해 점검 방법 찾아 주기
- 공식 사이트 결과만 쓰게 거르기(주소가 `.go.kr`이나 `.or.kr`인 것)
