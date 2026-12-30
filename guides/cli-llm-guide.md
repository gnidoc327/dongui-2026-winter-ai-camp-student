# Kiro를 LLM처럼 쓰기

Gemini 무료 한도를 다 쓰면 노트북과 챗봇이 멈춥니다.  
그때 **로그인해 둔 Kiro 구독**으로 이어서 합니다.

`kiro-cli`는 대화창으로 쓰는 프로그램입니다.  
그런데 **한 번 묻고 답만 받는 방법**도 있습니다.  
그래서 API 키 없이 Gemini나 Ollama 자리에 넣을 수 있습니다.

| 하고 싶은 일 | 어디를 보나 |
|---|---|
| 터미널에서 한 번 묻기 | [1절](#1-터미널에서-한-번-묻기) |
| 노트북과 예제를 Kiro로 돌리기, 모델 고르기 | [2절](#2-노트북과-예제를-kiro로-돌리기) |
| 내가 만든 챗봇에서 부르기 | [3절](#3-내가-만든-챗봇에서-부르기) |
| Claude 계정을 받았을 때 | [6절](#6-claude-계정을-받으면) |

## 먼저: 로그인

labs 폴더의 터미널에서 한 번만 합니다.

```bash
bash kiro-login.sh
```

되는지 봅니다.

```bash
uv run python -m common.llm --provider kiro "안녕하세요"
```

맨 윗줄에 `[kiro ...]`가 나오고 답이 나오면 된 것입니다.

## 1. 터미널에서 한 번 묻기

대화창을 열지 않고 답만 받습니다.

```bash
kiro-cli chat --no-interactive --model claude-sonnet-5.6 "공장 전기요금을 줄이는 방법을 한 문장으로 알려 줘"
```

파일을 함께 줄 수도 있습니다.  
`|`는 앞의 결과를 뒤의 명령에 넘기는 기호입니다.

```bash
cat memo.txt | kiro-cli chat --no-interactive --model claude-sonnet-5.6 "이 메모를 세 줄로 요약해 줘"
```

이렇게 부르는 것을 **헤드리스(headless) 모드**라고 합니다.  
화면(head) 없이 돈다는 뜻입니다.

더 보기: [Kiro CLI 문서](https://kiro.dev/docs/cli/headless/)(영어)

## 2. 노트북과 예제를 Kiro로 돌리기

**이 노트북만 바꾸기**: 노트북의 첫 코드 셀에서 쓸 줄 맨 앞의 `# `을 지우고 다시 실행합니다.

```python
os.environ["LLM_PROVIDER"] = "kiro:claude-sonnet-5.6"
```

`kiro` 뒤에 `:`을 쓰고 모델 이름을 붙입니다.  
`kiro`만 적으면 `claude-sonnet-5.6`이 답합니다.

그대로 두면 맨 윗줄의 Gemini가 답합니다.

**예제와 터미널까지 바꾸기**: `labs/.env`에서 한 줄만 바꿉니다.

```
LLM_PROVIDER=kiro
```

- `LLM_MODEL=` 뒤에 적은 것이 있으면 지웁니다.
- 예제는 껐다 켭니다.
- 노트북은 첫 코드 셀에서 고른 모델이 먼저입니다. 노트북마다 위의 방법으로 바꿉니다.
- 되돌릴 때는 `LLM_PROVIDER=gemini`로 바꿉니다.

**질문 하나만 다른 모델에게**: 코드에서 바로 고릅니다.

```python
from common.llm import chat, compare
print(chat("이번 주 사용량을 한 문장으로 요약해 줘: 1,200kWh", provider="kiro:gpt-5.6-luna"))
print(chat("이 그래프를 설명해 줘", images=["week_chart.png"], provider="kiro"))   # 그림도 됩니다

# 같은 질문을 여러 모델에게 묻고 견주기
compare("공장 전기요금을 줄이는 방법을 한 문장으로", ["gemini", "kiro:claude-sonnet-5.6", "ollama:gemma3:4b"])
```

**답 하나에 10초쯤 걸립니다.**  
물을 때마다 프로그램을 켰다 끄기 때문입니다.

## 3. 내가 만든 챗봇에서 부르기

Ollama처럼 **주소로 부르게** 켜 둡니다.

```bash
uv run python -m common.cli_llm
```

`kiro   쓸 수 있습니다`가 나오면 된 것입니다.  
이 창은 켜 둡니다.  
내 실습 서버에는 이미 켜져 있으니 치지 않아도 됩니다.

| | Ollama | Kiro |
|---|---|---|
| 주소 | `http://localhost:11434/v1` | `http://localhost:11435/v1` |
| 모델 이름 | `gemma3:4b` | `kiro` 또는 `kiro:gpt-5.6-luna`처럼 |
| API 키 | 아무 글자 | 아무 글자 |

부르는 모양이 OpenAI와 같아서, OpenAI나 Ollama용 코드에서 **주소와 모델 이름만** 바꾸면 됩니다.

```python
from openai import OpenAI

client = OpenAI(base_url="http://localhost:11435/v1", api_key="none")
answer = client.chat.completions.create(model="kiro", messages=[
    {"role": "system", "content": "당신은 공장 에너지 도우미입니다. 두 문장으로 답하세요."},
    {"role": "user", "content": "3호기 역률이 68%로 떨어졌어. 무엇부터 볼까?"},
])
print(answer.choices[0].message.content)
```

4일차에 만든 서비스의 챗봇은 `.env.local`의 두 줄만 바꿉니다.  
순서는 [4일차 README 4-3절](../labs/day4/README.md#kiro로-시험하기-gemini-한도가-찼을-때)에 있습니다.

## 4. 어떤 모델이 있고, 크레딧은 얼마나 드나

같은 짧은 질문 하나를 보내 보고 잰 값입니다(2026-12-30, 실습 서버).

| 모델 이름 | 만든 곳 | 답까지 | 크레딧 | 그림 |
|---|---|---|---|---|
| `kiro:claude-sonnet-5.6` (기본) | Anthropic | 10초 | 0.13 | 읽음 |
| `kiro:claude-opus-5.5` | Anthropic | 9초 | 0.12 | 읽음 |
| `kiro:gpt-5.6-terra` | OpenAI | 8초 | 0.11 | 읽음 |
| `kiro:gpt-5.6-luna` | OpenAI | 8초 | 0.03 | 읽음 |
| `kiro:grok-4.7` | xAI | 9초 | 0.11 | 읽음 |
| `kiro:deepseek-3.2` | DeepSeek | 7초 | 0.03 | 못 읽음 |
| `kiro:claude-haiku-5.5` | Anthropic | 8초 | 0.004 | 읽음 |

- 한 달 크레딧은 1,000입니다. 기본 모델로 하루 백 번을 물어도 13크레딧쯤입니다.
- 길게 묻거나 길게 답하면 더 듭니다.
- 그림을 못 읽는 모델을 골라도, 그림이 있는 질문은 기본 모델이 대신 답합니다.
- 다른 이름과 크레딧 배수는 `kiro-cli chat --list-models`로 봅니다. 사람마다 목록이 다를 수 있습니다.
- 남은 크레딧은 Kiro CLI 안에서 `/usage`로 봅니다.

## 5. 안 되는 것과 지킬 것

- **배포한 사이트(Vercel)에서는 안 됩니다.**  
  Kiro는 내 컴퓨터에 로그인되어 있어 Vercel이 부를 수 없습니다.  
  배포한 사이트에서는 Gemini 키를 씁니다.
- **남에게 여는 서비스의 뒤에 붙이지 않습니다.**  
  구독은 나 혼자 쓰는 것입니다.  
  만들면서 시험하고, 내 컴퓨터에서 시연할 때만 씁니다.
- `temperature`와 `max_tokens`는 듣지 않습니다.
- 모델이 도구를 스스로 부르는 기능(Tool Calling)은 없습니다.  
  노트북 2-6과 3-4처럼 **글로 시키는 방식**은 됩니다.
- 보낸 글은 그 회사의 컴퓨터로 갑니다.  
  실제 공장 데이터는 원본 말고 **집계한 숫자만** 보냅니다.

## 6. Claude 계정을 받으면

Claude 계정은 아직 나누어 주지 않았습니다.  
받은 뒤에 이렇게 합니다. 없어도 수업은 모두 할 수 있습니다.

1. 터미널에서 `claude`를 치고, 나오는 대로 로그인합니다.
2. 위에서 `kiro`라고 적은 자리에 `claude`를 적습니다.

| 어디에 | 적는 법 |
|---|---|
| 노트북의 첫 코드 셀 | `os.environ["LLM_PROVIDER"] = "claude:sonnet"` |
| `labs/.env` | `LLM_PROVIDER=claude` |
| 터미널에서 한 번 묻기 | `claude -p --model sonnet "질문"` |
| 주소로 부를 때 | 모델 이름을 `claude`로 |

더 보기: [Claude Code 문서](https://code.claude.com/docs/en/headless)(영어)

## 안 될 때

| 나온 글 | 할 일 |
|---|---|
| `kiro 에 로그인하지 않았습니다` | labs 폴더에서 `bash kiro-login.sh` |
| `claude 에 로그인하지 않았습니다` | Claude 계정을 받은 사람만 씁니다. `claude`를 켜고 로그인합니다. 묻지 않으면 `/login`을 칩니다 |
| `kiro-cli 가 설치되어 있지 않습니다` | `bash kiro-login.sh`가 설치까지 합니다 |
| `이라는 모델이 없습니다` | 모델 이름을 다시 봅니다.<br>`labs/.env`의 `LLM_MODEL=` 뒤에 적은 것이 있으면 지웁니다 |
| `구독의 한도를 다 쓴 것 같습니다` | `LLM_PROVIDER`를 `gemini`나 `ollama`로 바꿉니다 |
| 챗봇에 `LLM에 연결하지 못했습니다` | 3절의 프로그램이 꺼져 있습니다. 다시 켭니다 |
| `11435 포트를 이미 쓰고 있습니다` | 벌써 켜져 있습니다. 그대로 씁니다 |
