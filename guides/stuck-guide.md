# 막혔을 때: 혼자 푸는 순서

수업은 한 단계에서 멈추지 않습니다.  
아래 순서로 5분만 해 보고, 안 풀리면 **3번의 돌아가는 길로 수업을 계속합니다.**

안 된 설치는 쉬는 시간에 다시 합니다.

## 1. 화면의 글을 표에서 찾기 (1분)

오류가 길어도 **맨 아래 줄**과 `→`, `❌`가 붙은 줄만 봅니다.  
그 줄에서 영어 몇 단어를 골라 `Ctrl + F`(macOS는 `Cmd + F`)로 찾습니다.

| 어디서 막혔나 | 볼 표 |
|---|---|
| 실습 명령, 노트북 셀 | [labs/README.md의 "안 될 때"](../labs/README.md#안-될-때) |
| Windows 설치, WSL, Ollama, API 키, Docker | [세팅 가이드](setup-guide.md)의 각 단계 끝에 있는 표 |
| JupyterLab이 안 열리거나 끊김 | [세팅 가이드 '방법 1'의 표](setup-guide.md#방법-1-브라우저-jupyterlab) |
| 내 실습 서버(주소, 비밀번호, 커널) | 아래 [내 실습 서버로 실습하기](#내-실습-서버로-실습하기) |
| 3일차부터 내 PC(WSL2)로 하다가 | 아래 [WSL2로 하다 막혔을 때](#wsl2로-하다-막혔을-때) |
| 3일차 Docker(DB, Floci) | 노트북 3-2 맨 위의 **안 될 때** 표 |
| zsh, Homebrew | [터미널 가이드](terminal-guide.md) |
| Kiro 설치·로그인·MCP | [Kiro 가이드의 "문제 해결"](kiro-setup-guide.md#문제-해결) |
| 4일차 배포, 데이터베이스, 챗봇 | [4일차 README의 "문제 해결"](../labs/day4/README.md#문제-해결) |
| 5일차 예제 | [예제 README의 "안 될 때"](../labs/examples/README.md#안-될-때) |
| 팀 저장소, 팀 프로젝트 | [팀 프로젝트의 "안 될 때"](../labs/project/README.md#안-될-때), 배포는 [서버를 다룰 때](../labs/project/deploy.md#5-서버를-다룰-때) |
| 실제 데이터 | [프로젝트 안내](project-guide.md#실제-데이터-받기) |

## 2. AI에게 물어보기 (3분)

표에 없으면 Kiro 채팅이나 https://gemini.google.com 에 아래를 붙여 넣고 `[ ]`를 채웁니다.

```
나는 터미널을 처음 쓰는 학생이야. 아래에서 막혔어.
- 컴퓨터: [Windows 11의 Ubuntu 24.04(WSL2) / macOS]
- 하려던 것: [예: 3일차 Docker 켜기]
- 친 명령: [명령]
- 나온 글: [맨 아래 20줄쯤]
까닭을 한 문장으로 말하고, 칠 명령을 한 번에 하나씩 알려 줘.
파일을 지우는 명령이나 다시 설치하는 명령이면 무엇이 지워지는지 먼저 말해 줘.
```

- **붙여 넣기 전에 비밀을 지웁니다.**  
  API 키, `postgresql://`로 시작하는 주소, 비밀번호, 이메일입니다.
- 아래가 들어간 답은 **파일이나 데이터가 지워지는 명령**이라 그대로 치지 않습니다.
  - `rm -rf`, `wsl --unregister`, `git reset --hard`, `docker ... -v`
- 답대로 했는데 다른 글이 나오면 그 글을 이어서 붙여 넣습니다.
- 두 번 해도 안 되면 3번으로 갑니다.

## 3. 돌아가는 길: 안 되는 것 없이 수업 계속하기

| 안 되는 것 | 이렇게 계속합니다 |
|---|---|
| WSL이 안 깔림, Intel 칩 맥, macOS를 올릴 수 없음, ARM 칩 Windows, 설치 권한이 없는 노트북, 메모리 4GB PC | 아래 [내 실습 서버로 실습하기](#내-실습-서버로-실습하기) |
| PowerShell에서 `wsl`을 못 찾음 (`'wsl' 용어가 ... 인식되지 않습니다`) | [Windows 버전이 낮을 때](setup-guide.md#windows-버전이-낮을-때-wsl을-찾을-수-없음).<br>오늘 노트북만 급하면 아래 [PowerShell로 1일차 노트북만 열기](#powershell로-1일차-노트북만-열기-windows-임시) |
| C:가 좁은데 다른 드라이브(D:, E: 등)가 있음, 재부팅하면 설치한 것이 사라지는 PC | [다른 드라이브에 설치하기와 다시 연결하기](setup-guide.md#다른-드라이브에-설치하기-c가-좁거나-재부팅하면-초기화되는-pc) |
| 저장 공간이나 메모리가 모자람 | `gemma3:1b`로 바꾸거나(`uv run python -m common.hardware --use gemma3:1b`) Gemini 키만 씁니다 |
| 로컬 모델(Ollama)이 안 됨 | Gemini 키만 있으면 1·2일차 실습은 됩니다.<br>3일차 2·3교시(3-2, 3-3)와 6교시의 노트북 3-6 3절부터는 옆 사람 화면으로 봅니다.<br>임베딩에 Ollama가 있어야 합니다.<br>4·5교시(3-4, 3-5)는 되고, 문서 담당의 답만 안 나옵니다 |
| Gemini 키를 못 만듦, 하루 한도를 다 씀 | 키가 없으면 Kiro나 로컬 모델이 대신 답합니다.<br>한도를 다 썼으면 노트북 첫 코드 셀에서 `gemini-3.1-flash-lite` 줄의 `# `을 지웁니다(한도를 따로 셉니다).<br>Kiro나 Ollama 줄도 됩니다: [Kiro를 LLM처럼 쓰기](cli-llm-guide.md) |
| `서버가 붐벼 답을 받지 못했습니다`, `503` | 구글 서버에 사람이 몰린 것입니다. 1~2분 뒤에 다시 합니다.<br>큰 모델을 골랐으면 첫 코드 셀에서 `gemini-3.5-flash-lite`로 돌아갑니다 |
| Kiro 로그인이 안 됨, 비밀번호 메일이 없음 | [Kiro 계정 문제](#kiro-계정-문제) 대로 글을 남깁니다.<br>그동안 이 표 바로 아래의 **Kiro 없이 실습하기**대로 합니다 |
| Kiro IDE만 안 열림 (스마트 앱 컨트롤) | Kiro CLI(WSL2 터미널의 labs 폴더에서 `kiro-cli`)와 브라우저 JupyterLab으로 합니다.<br>처음에 이 폴더를 믿느냐고 물으면 믿는다고 답합니다.<br>파일은 `#File` 대신 `@common/data.py`처럼 짚습니다.<br>Hook은 `labs/.kiro/hooks/forecast-check.json`의 `"enabled"`를 `true`로 고칩니다(`-windows`가 붙은 파일이 아닙니다).<br>`kiro-cli`를 끄고 `kiro-cli chat --v3 --trust-workspace`로 다시 켭니다.<br>`--v3`가 없으면 Hook이 돌지 않습니다 |
| Docker가 안 됨 | 3일차 2교시는 노트북 3-2의 2절까지, 3교시(3-3)와 4일차 4교시는 옆 사람 화면으로 봅니다.<br>3일차 4~6교시와 4일차 2·3·5교시는 Docker 없이 됩니다(3일차 문서 담당의 답만 안 나옵니다).<br>4일차 6교시와 5일차 1교시에는 내 노트북 화면(`localhost:3000`)에 "DB에 연결하지 못했습니다"가 나옵니다.<br>고친 것은 `npm run build`가 통과하면 GitHub에 올려 **배포한 주소**에서 봅니다.<br>배포한 주소에서는 예측이 안 되니 예측 말고 다른 것을 고릅니다 |
| GitHub나 Vercel 가입이 안 됨 | 4일차는 옆 사람과 한 주소로 같이 합니다.<br>화면을 고치는 실습은 내 노트북에서 `npm run dev`로 합니다 |
| 노트북의 숫자나 셀이 뒤엉킴 | 처음 파일로 되돌립니다.<br>labs 폴더에서 `git checkout -- day2/2_04_forecast.ipynb`(파일 이름은 내 것으로).<br>**그 노트북에서 고친 것은 사라집니다.**<br>남기려면 먼저 파일을 다른 이름으로 복사합니다 |
| 실습 환경이 통째로 이상함 | labs 폴더에서 `rm -rf .venv` 뒤 `bash setup.sh`.<br>`.venv`는 설치한 패키지 폴더입니다.<br>지워도 노트북, `.env`, 데이터는 그대로입니다 |

**Kiro 없이 실습하기**

- **노트북**은 브라우저 JupyterLab으로 합니다.
- **Kiro에게 시키는 실습**은 https://gemini.google.com 에 같은 말을 붙여 넣습니다.
  - Gemini는 내 파일을 못 봅니다.  
    말에 파일 이름이 나오면 **그 파일의 내용도 함께** 붙입니다.
  - 받은 코드는 새 셀이나 그 파일에 넣습니다.
  - `.env`와 `.env.local`은 붙이지 않습니다.
- **Steering과 Specs**는 옆 사람 화면으로 봅니다.
- **2-4의 Hook**은 직접 고쳐서 같은 결과를 봅니다.
  1. JupyterLab에서 `tools/check_forecast.py`를 열어 `FEATURES`의 `roll_24`를 직접 지웁니다.
  2. labs 폴더에서 `uv run python tools/check_forecast.py --max 7`을 칩니다.
  3. 되돌릴 때는 `git checkout tools/check_forecast.py`를 칩니다.

## 빠졌다가 온 날: 여기서 시작합니다

노트북은 앞 날에 만든 파일을 쓰지 않습니다.  
`bash setup.sh`가 끝나 있으면 그날 것부터 바로 합니다.

| 빠진 때 | 시작할 곳 |
|---|---|
| 1일차 오전 | [세팅 가이드](setup-guide.md) 1단계부터.<br>터미널 가이드는 3번(Homebrew)까지만 |
| 2일차, 3일차 | 그날 노트북부터.<br>빠진 날의 노트북은 나중에 봅니다.<br>3일차 3교시에 왔으면 labs 폴더에서 `(cd day3 && docker compose up -d)`를 치고 3-3부터 |
| 4일차 2교시 | [4일차 README](../labs/day4/README.md) 1절(첫 배포)을 먼저, 이어서 2절 |
| 4일차 하루 | 5일차 1교시에 4일차 README 1절과 2절.<br>2교시부터는 4일차 것 없이 됩니다 |

## BIOS에서 가상화 켜기 (Windows, `0x80370102`)

가상화는 컴퓨터 안에서 다른 컴퓨터를 하나 더 돌리는 CPU 기능입니다.  
WSL2와 Docker가 씁니다.

먼저 **작업 관리자**(`Ctrl + Shift + Esc`) → **성능** → **CPU**에서 오른쪽 아래 **가상화**를 봅니다.

- `사용`이면 BIOS는 그대로 두고 [Windows 기능 켜기](setup-guide.md#windows-기능-켜기-windows-1011-wsl2와-docker가-안-켜질-때)를 합니다.
- `사용 안 함`이면 아래를 합니다.

1. 하던 일을 저장하고 충전기를 꽂습니다.  
   이 안내는 **휴대폰으로 열어 둡니다**(노트북이 꺼집니다).
2. **BitLocker 복구 키를 확인합니다.**
   - BIOS를 바꾼 뒤 Windows가 복구 키를 물을 수 있습니다.
   - 휴대폰으로 https://account.microsoft.com/devices/recoverykey 에 로그인해 내 키가 보이는지 봅니다.
   - 물어보지 않으면 쓸 일이 없습니다.
3. **설정 → 시스템 → 복구**에서 고급 시작 옵션의 **지금 다시 시작**을 누릅니다.
   - Windows 10은 **설정 → 업데이트 및 보안 → 복구**입니다.
4. 파란 화면에서 **문제 해결 → 고급 옵션 → UEFI 펌웨어 설정 → 다시 시작**을 누릅니다.
5. BIOS 화면에서 `Virtualization`이 들어간 항목을 찾아 **Enabled**로 바꿉니다.
   - 메뉴는 대개 **Advanced**, **Configuration**, **Security**, **CPU** 가운데 있습니다.
   - 이름은 Intel은 `Intel Virtualization Technology`나 `VT-x`, AMD는 `SVM Mode`입니다.
   - 다른 항목은 건드리지 않습니다.
6. **F10**(Save and Exit)으로 저장하고 나옵니다.  
   Windows가 켜지면 하던 명령을 다시 칩니다.

노트북 회사별 공식 순서입니다([Microsoft 안내](https://support.microsoft.com/ko-kr/windows/experience/enable-virtualization-on-windows)에 모아 둔 것).

[ASUS](https://www.asus.com/support/FAQ/1043181) · [Dell](https://www.dell.com/support/kbdoc/000195978/) · [HP](https://support.hp.com/us-en/document/ish_5637142-5637191-16) · [Lenovo](https://support.lenovo.com/solutions/ht500006) · [Acer](https://community.acer.com/kb/articles/14750)

- 거기에도 없으면 휴대폰으로 `노트북 모델 이름 + 가상화 켜기`를 찾습니다.
- 학교나 회사 노트북이라 BIOS에 비밀번호가 걸려 있으면 아래 '브라우저에서 실습하기'로 갑니다.

## 내 실습 서버로 실습하기

**3일차부터는 이것으로 합니다.**  
WSL2를 이미 설정한 사람은 [내 PC로 해도 됩니다](setup-guide.md#3일차부터-wsl2로-실습하기).  
강사가 학생마다 하나씩 준비한 리눅스 컴퓨터이고, 브라우저로 씁니다.

- 설치할 것이 없습니다. AWS 계정도 필요 없습니다.
- 1일차와 2일차에 하던 설치와 설정을 미리 해 두었습니다.  
  로컬 모델 여덟 개, Docker, 실습 데이터, Kiro CLI, Claude Code, 4일차에 쓸 MCP까지 들어 있습니다.
- 팀 프로젝트에 쓸 실제 데이터도 `data/power_daton/`에 들어 있습니다.
- 내가 할 것은 **Gemini 키 넣기**와 **Kiro 로그인**, 두 가지뿐입니다.
- 서버를 껐다 켜도 **주소와 파일은 그대로**입니다.  
  편집기, Ollama, DB와 가짜 AWS는 저절로 다시 켜집니다. 4일차 뒤에는 예측 서버도 저절로 켜집니다.
- 로컬 모델(Ollama)을 쓰는 수업 날에는 강사가 더 빠른 서버로 바꿔 둡니다.  
  그 밖의 날에는 작은 서버라 로컬 모델이 느리거나 멈출 수 있습니다. 그때는 Gemini를 씁니다.

### 처음 한 번

1. 과정 슬랙 채널의 **실습 서버 주소** 탭을 열고, **내 번호의 주소**를 누릅니다.  
   노트북, 학교 PC, 태블릿 어디서나 열립니다.
2. 같은 줄에 있는 **비밀번호**를 복사해 넣고 **들어가기**를 누릅니다.  
   화면 위에 `동의대 AI 캠프`와 내 번호가 보이면 맞게 들어온 것입니다.
3. 왼쪽 파일 목록에서 `.env`를 열어 Gemini 키를 넣습니다.
   - `GEMINI_API_KEY=` 바로 뒤에 붙여 넣습니다. 저장은 저절로 됩니다.
   - 어제 쓰던 키는 내 Codespace의 `labs/.env`에 있습니다. 없으면 [세팅 가이드 4-2](setup-guide.md)대로 새로 만듭니다.
   - 키가 없어도 노트북은 돕니다. 아래 5번으로 Kiro에 로그인해 두면 Kiro가 대신 답합니다.  
     로그인도 안 했으면 서버 안의 로컬 모델이 답합니다(많이 느립니다).
4. `00_check_notebook.ipynb`를 엽니다.
   - 커널은 저절로 골라집니다. 몇 초 뒤 오른쪽 위에 **.venv (Python 3.12.3)** 이 보입니다.
   - **모두 실행**을 눌러 `실습 환경(.venv) 사용: True`가 나오면 준비가 끝났습니다.
5. Kiro에 로그인합니다.  
   왼쪽 위 메뉴(줄 세 개)에서 **터미널**, **새 터미널**을 누르고 칩니다.

   ```bash
   bash kiro-login.sh
   ```

   그다음은 [Kiro CLI 로그인](#codespaces에서-kiro-cli-로그인)의 2번부터와 같습니다.

### Kiro 쓰기

| 무엇 | 켜는 법 | 알아 둘 것 |
|---|---|---|
| Kiro CLI | 터미널에서 `kiro-cli` | 최신 Sonnet 모델(`claude-sonnet-5.6`)로 맞춰 두었습니다.<br>얼마나 깊이 생각할지(effort)는 `xhigh`입니다.<br>바꾸려면 Kiro 안에서 `/model`이나 `/effort`를 칩니다 |
| Claude Code | 터미널에서 `claude` | 계정이 있는 사람만 씁니다. 켜고 나오는 대로 로그인합니다.<br>없어도 수업과 프로젝트는 Kiro로 모두 할 수 있습니다 |

- Kiro 크레딧(AI를 쓰면 줄어드는 양)은 한 달에 1,000입니다.  
  지금 설정(Sonnet, `xhigh`)은 `auto`의 두 배 남짓 듭니다. 같은 작은 일을 시켰을 때 0.26과 0.11크레딧이었습니다.  
  남은 양은 Kiro 안에서 `/usage`로 봅니다.
- 노트북과 챗봇의 답도 Kiro가 쓰게 할 수 있습니다. 모델도 고릅니다: [Kiro를 LLM처럼 쓰기](cli-llm-guide.md)
- 두 도구의 명령과 규칙 파일(`AGENTS.md`, `CLAUDE.md`): [AI 도구 쓰는 법](../labs/project/ai-tools.md)

### 어제 Codespace에서 한 것 옮기기 (안 해도 됩니다)

노트북은 앞 날에 만든 파일을 쓰지 않으니 옮기지 않아도 수업을 할 수 있습니다.

남기고 싶은 파일이 있으면 이렇게 합니다.

1. Codespace의 왼쪽 목록에서 그 파일을 오른쪽 클릭하고 **다운로드**를 누릅니다.
2. 받은 파일을 실습 서버의 왼쪽 목록에 끌어다 놓습니다.

### 수업 자료와 다른 점

자료에 Codespaces라고 적힌 것은 **내 실습 서버**로 바꿔 읽습니다.

주소를 열면 늘 **`labs` 폴더**가 열려 있고, 새 터미널도 `labs`에서 시작합니다.

- 새 터미널에서는 자료의 `cd ~/dongui-2026-winter-ai-camp-student/labs`를 치지 않아도 됩니다. 쳐도 됩니다.
- 자료의 `labs/day3/...`은 왼쪽 목록에서 `day3/...`을 누릅니다.

| 수업 자료에 나오는 것 | 내 실습 서버에서는 |
|---|---|
| `http://localhost:3000`, `http://127.0.0.1:7860` 열기 | 편집기 아래쪽 **포트(PORTS)** 탭에서 그 번호 줄의 주소를 누릅니다.<br>새 탭에 바로 열리고, 로그인한 나만 볼 수 있습니다 |
| Ollama 설치, 모델 받기 | 하지 않습니다. `gemma3:4b`, `bge-m3`, `qwen3:4b`가 들어 있습니다.<br>견줘 볼 `gemma3:1b`, `gemma4:e2b`, `qwen3.5:4b`, `llama3.2:3b`, `exaone3.5:2.4b`도 있습니다 |
| 실제 데이터 `power_daton.zip` 받기 | 받지 않습니다. `data/power_daton/`에 이미 들어 있습니다 |
| **커널 선택** → **dongui-winter-ai-labs (3.12.x)** | 고르지 않습니다. 저절로 골라집니다.<br>이름은 **.venv (Python 3.12.3)** 으로 보입니다. 같은 것입니다 |
| `kiro-cli --v3`로 켜기 | `kiro-cli`만 쳐도 됩니다. 같은 것이 켜집니다 |
| Kiro의 `requires approval`, **Allow once** | 거의 나오지 않습니다. **묻지 않고 하도록** 미리 켜 두었습니다.<br>하나씩 물어보게 하려면 `kiro-ask`로 켭니다.<br>잘못 고쳤으면 `git checkout -- 파일이름`으로 되돌립니다 |
| **Stop codespace** 누르기 | 누를 것이 없습니다. 브라우저 탭만 닫습니다.<br>서버는 강사가 끄고 켭니다 |

### 안 될 때

| 나온 것 | 할 일 |
|---|---|
| 주소가 열리지 않고 계속 기다림 | 슬랙 탭에서 내 번호의 주소를 다시 누릅니다.<br>직접 칠 때는 `https://`까지 넣습니다.<br>1분 뒤 새로고침합니다.<br>그래도 안 되면 서버가 꺼져 있는 것이니 강사에게 내 번호를 말합니다.<br>수업이 없는 시간에는 꺼 둘 수 있습니다 |
| `비밀번호가 다릅니다` | 받은 글자를 복사해서 붙여 넣습니다. 가운데 `-`도 들어갑니다 |
| `너무 여러 번 틀렸습니다` | 1분 뒤에 다시 넣습니다 |
| 오른쪽 위에 **커널 선택**이 그대로 보임 | 10초 기다립니다. 그래도 같으면 브라우저를 새로고침합니다.<br>직접 고를 때는 **커널 선택** → **Python Environments...** → 별표가 붙은 **.venv** |
| 편집기가 멈추거나 연결이 끊겼다고 나옴 | 브라우저를 새로고침합니다. 파일은 저절로 저장되어 있습니다 |
| 포트 탭의 주소를 눌렀는데 오류 화면 | 그 프로그램이 꺼진 것입니다.<br>터미널에서 다시 켜고(`npm run dev`, `app.py`) 새로고침합니다 |
| Docker가 안 됨 | `sudo systemctl restart docker`를 칩니다 |
| 어제 켜 둔 서비스 화면(3000)이 꺼져 있음 | 서버를 껐다 켜면 이것만 다시 켭니다.<br>터미널에서 `cd ~/my-energy-service && npm run dev` |
| `DB에 연결하지 못했습니다`, 예측이 안 됨 | 서버를 막 켰으면 1~2분 기다렸다가 새로고침합니다.<br>그래도 같으면 labs 폴더에서 직접 켭니다.<br>3일차 것: `(cd day3 && docker compose up -d)`<br>4일차 것: `(cd day4 && docker compose up -d --wait)`, 이어서 `bash day4/lambda/deploy_floci.sh` |

- **공용 PC에서 썼으면** 왼쪽 위 메뉴에서 **로그아웃**을 누르고 나갑니다.
- 서버에는 내 Gemini 키와 GitHub 로그인이 들어 있습니다. 주소와 비밀번호를 남에게 주지 않습니다.
- 과정이 끝나면 서버를 지웁니다. 남길 것은 GitHub에 올리거나 내려받아 둡니다.

## WSL2로 하다 막혔을 때

3일차부터 내 PC로 하는 사람이 보는 표입니다.  
켜는 순서는 [3일차부터 WSL2로 실습하기](setup-guide.md#3일차부터-wsl2로-실습하기)에 있습니다.

| 나온 것 | 할 일 |
|---|---|
| `Cannot connect to the Docker daemon`, `failed to connect to the docker API` | Docker Desktop이 꺼져 있습니다.<br>Windows 시작 메뉴에서 켜고 1분 뒤에 다시 칩니다 |
| `docker`를 못 찾음, `permission denied` | [세팅 가이드의 Docker 설치](setup-guide.md#docker-설치) 끝에 있는 표를 봅니다 |
| `port is already allocated` (5433이나 4566) | 다른 컨테이너가 그 포트를 쓰고 있습니다. labs 폴더에서 차례로 칩니다.<br>`(cd day4 && docker compose stop)`<br>`(cd day3 && docker compose down)`<br>`(cd day3 && docker compose up -d)` |
| 셀에 `PostgreSQL에 연결할 수 없습니다` | DB가 꺼져 있습니다.<br>labs 폴더에서 `(cd day3 && docker compose up -d)`를 치고 그 셀을 다시 실행합니다 |
| 셀에 `Ollama에 연결할 수 없습니다`, `Connection error` | Ollama가 꺼져 있습니다. `sudo systemctl start ollama`를 칩니다.<br>`System has not been booted with systemd`가 나오면 창을 하나 더 열어 `ollama serve`를 켜 둡니다 |
| 셀에 `임베딩 모델 'bge-m3'을 쓸 수 없습니다` | `ollama pull bge-m3`를 칩니다(약 1.2GB) |
| `model requires more system memory`, 컴퓨터가 멈칫거림 | 메모리가 모자랍니다. 브라우저 탭과 다른 프로그램을 닫습니다.<br>그래도 같으면 `ollama pull gemma3:1b`를 치고, 첫 코드 셀의 줄을 `ollama:gemma3:1b`로 고칩니다 |
| 로컬 모델의 답이 아주 느림 | labs 폴더에서 `uv run python -m common.hardware --test`로 그래픽카드를 쓰는지 봅니다.<br>급하면 첫 코드 셀에서 맨 윗줄의 Gemini만 켜 둡니다 |
| 브라우저에 노트북이 안 열림 | [세팅 가이드 '방법 1'의 표](setup-guide.md#방법-1-브라우저-jupyterlab)를 봅니다 |
| 5분이 지나도 안 풀림 | 오늘은 위의 [내 실습 서버](#내-실습-서버로-실습하기)로 합니다. 수업 시간에는 내 번호의 서버가 켜져 있습니다 |

## 브라우저에서 실습하기 (GitHub Codespaces)

> 1일차와 2일차에 쓴 방법입니다. 3일차부터는 위의 [내 실습 서버](#내-실습-서버로-실습하기)로 합니다.

내 노트북에 아무것도 설치하지 않고, GitHub이 빌려 주는 리눅스 컴퓨터를 브라우저로 쓰는 방법입니다.

- GitHub 무료 계정은 한 달에 120코어시간(2코어로 60시간)과 저장 공간 15GB가 무료입니다(2026년 12월 기준).
- 카드를 등록하지 않으면 한도를 넘어도 요금이 나오지 않고 멈춥니다.

### 처음 한 번

1. https://github.com 에 가입하고 로그인합니다.
2. https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student 를 엽니다.
   - 초록색 **Code → Codespaces → Create codespace on main**을 누릅니다.
   - 3~5분 뒤 브라우저에 편집기와 터미널이 나옵니다.
   - 편집기 글자는 브라우저 언어를 따라 한국어나 영어로 나옵니다.
   - 이 폴더를 믿느냐고 물으면 **폴더 신뢰 및 계속**(Trust)을 누릅니다.
   - Docker, Node.js, `gh`, AWS CLI는 이미 들어 있습니다.
3. 터미널에 설치 과정이 저절로 나옵니다.  
   **✅ Codespaces 준비 끝**이 나올 때까지 5분쯤 기다립니다.

   - 실습 폴더 잇기, `uv`와 Python, 실습 패키지, 데이터, Kiro CLI까지 한 번에 합니다.
   - 끝나면 새 터미널을 엽니다(왼쪽 위 `≡` → **터미널 → 새 터미널**).

   **안 나왔거나, 12월 29일 아침 전에 만든 Codespace면** 터미널에 이 두 줄을 칩니다.  
   여러 번 해도 됩니다.

   ```bash
   cd /workspaces/dongui-2026-winter-ai-camp-student
   git stash; git pull; bash labs/codespaces.sh; exec bash
   ```

   `uv: command not found`나 `No such file or directory`가 나올 때도 이 두 줄입니다.  
   `git stash`는 내가 고친 것을 따로 보관하는 명령입니다(꺼내기: `git stash pop`).

4. 왼쪽 파일 목록에서 `labs/.env`를 열어 Gemini 키를 넣습니다.  
   빌린 컴퓨터에는 그래픽카드가 없어 로컬 모델 대신 Gemini를 씁니다.
5. `labs/00_check_notebook.ipynb`를 엽니다.
   - 오른쪽 위 **커널 선택**(Select Kernel) → **Python 환경...**(Python Environments...) → **dongui-winter-ai-labs (3.12.x)** 를 고릅니다.
   - 이름 옆에 `labs/.venv/bin/python`이 붙어 있는 것입니다.
   - 안 보이면 브라우저를 새로고침합니다.
   - **모두 실행**(Run All)을 눌러 `실습 환경(.venv) 사용: True`가 나오면 준비가 끝났습니다.

### 수업 자료와 다른 점

| 수업 자료에 나오는 것 | Codespaces에서는 |
|---|---|
| WSL, zsh, Homebrew, Docker, Node.js, AWS CLI, `gh` 설치 | 하지 않습니다 |
| Kiro IDE로 폴더 열기 | 지금 보는 브라우저 편집기를 씁니다.<br>Kiro에게 시키는 실습은 터미널의 Kiro CLI로 합니다([로그인](#codespaces에서-kiro-cli-로그인), [쓰는 법](#kiro-cli-쓰는-법)) |
| `bash download.sh` | 1일차에는 치지 않습니다.<br>4일차 준비에서는 **새 자료를 받은 뒤** 칩니다.<br>저장 공간(32GB) 때문에 모델은 건너뛰고 Docker 이미지와 화면 패키지만 받습니다.<br>모델은 필요한 것만 따로 받습니다([2일차](#2일차에-로컬-모델-받기), [3일차](#3일차와-4일차에-더-할-것)) |
| `http://localhost:3000`, `http://127.0.0.1:7860` 열기 | 편집기 아래쪽 **포트(PORTS)** 탭에서 그 번호 줄의 주소를 누릅니다.<br>처음에는 확인 화면이 나옵니다.<br>**Continue**를 누릅니다.<br>이 주소는 나만 열 수 있습니다 |
| 슬라이드의 노트북 링크(`노트북 2-1`) | GitHub에서 내용만 보여 줍니다.<br>실행은 편집기 왼쪽 목록에서 장 맨 아래에 적힌 경로(`labs/day2/...`)의 파일을 엽니다 |
| 4일차 `.env.local`의 `LLM_PROVIDER=ollama` | 그대로 두고, 챗봇 칸에서 **Gemini**를 골라 내 키를 넣습니다 |

### Codespaces에서 Kiro CLI 로그인

Kiro IDE는 내 컴퓨터에 설치하는 프로그램이라 Codespaces 안에서는 쓸 수 없습니다.  
대신 터미널에서 Kiro CLI를 씁니다.

1. 편집기 아래쪽 터미널에 칩니다.

   ```bash
   bash ~/dongui-2026-winter-ai-camp-student/labs/kiro-login.sh
   ```

   Kiro CLI가 없으면 설치부터 해 줍니다.

2. 로그인 방법을 물으면 **Use with Your Organization**을 고릅니다.  
   보통은 묻지 않고 주소와 코드가 바로 나옵니다.
3. 터미널에 나온 주소를 내 브라우저에서 엽니다.
   - 화면의 코드가 터미널의 코드와 같은지 봅니다.
   - Kiro 계정으로 로그인하고 **액세스 허용**을 누릅니다.
4. 터미널로 돌아와 확인합니다.

   ```bash
   kiro-cli whoami
   cd ~/dongui-2026-winter-ai-camp-student/labs
   kiro-cli --v3
   ```

   **Trust this workspace?** 가 나오면 **Trust, continue**에서 Enter를 칩니다.  
   대화를 끝낼 때는 `/quit`을 칩니다.

로그인이 안 되면 기다리지 말고 위의 **Kiro 없이 실습하기**대로 합니다.

### Kiro CLI 쓰는 법

켤 때는 늘 **실습 폴더에서** 이렇게 칩니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
kiro-cli --v3
```

- `--v3`를 붙여야 2일차의 Hook이 돕니다.
- 터미널 칸 오른쪽 위의 **+** 로 터미널을 하나 더 열어, 하나는 Kiro, 하나는 명령용으로 쓰면 편합니다.

| 하고 싶은 일 | 치는 것 |
|---|---|
| 시키기 | 말로 적고 Enter |
| 파일을 짚어서 시키기 | 시킬 말을 먼저 쓰고 **맨 뒤에** `@파일`을 붙입니다.<br>예: `이 파일이 하는 일을 세 줄로 알려 줘 @common/data.py`<br>보내질 때까지 Enter를 칩니다(짚은 파일마다 한 번 더) |
| 폴더를 짚기 | `@data/docs/`처럼 `/`로 끝냅니다 |
| 줄 바꾸기 | `Ctrl + J` |
| Kiro 안에서 터미널 명령 치기 | 앞에 `!`를 붙입니다. 예: `!ls` |
| 대화 비우고 새로 시작 | `/clear` |
| 지난 대화 이어 하기 | 터미널에서 `kiro-cli --v3 --resume` |
| 규칙(Steering)이 붙었는지 보기 | `/context show` |
| Hook이 켜졌는지 보기 | `/hooks` |
| 연결한 MCP 보기 | `/mcp` |
| 만들기 전에 계획부터(Specs, 4일차) | `/spec new 이름` |
| 모델 바꾸기 | `/model` |
| 얼마나 깊이 생각할지(effort) 바꾸기 | `/effort` |
| 남은 크레딧 보기 | `/usage` |
| 하던 일 멈추기, 열린 창 닫기 | **Esc** |
| 끝내기 | `/quit` |

**`requires approval`이 나오면** Kiro가 파일을 고치거나 명령을 쳐도 되는지 묻는 것입니다.

- 내용을 읽어 보고 괜찮으면 **Allow once**에서 Enter를 칩니다.
- 안 되면 화살표로 **Deny once**를 고릅니다.
- 한 번 시키면 두세 번 물을 수 있습니다.  
  멈춘 것처럼 보이면 이 물음이 떠 있는지 봅니다.

**묻지 않고 하게 하려면(전부 허락하기)**

내 실습 서버에는 이미 켜져 있습니다. `kiro-cli`만 치면 됩니다.  
다른 컴퓨터에서는 Kiro CLI 안에서 이렇게 칩니다.

```
/tools trust-all
```

1. 경고 화면이 나오면 아래 화살표를 한 번 눌러 **Yes, I accept**에서 Enter를 칩니다.  
   처음 골라져 있는 것은 No입니다. **Yes, and don't ask again**은 고르지 않습니다.
2. 입력칸 위에 **Trust All Tools active**가 보이면 켜진 것입니다.
3. 끌 때는 `/quit`으로 끄고 `kiro-cli --v3`로 다시 켭니다. 그러면 다시 물어봅니다.

- 켜 두면 Kiro가 파일을 지우거나 명령을 칠 때도 묻지 않습니다.
- **내 실습 서버와 Codespaces에서만 씁니다.** 내 노트북(WSL2도), 회사 컴퓨터, 진짜 데이터가 든 DB에는 쓰지 않습니다.
- 거기에도 내 Gemini 키와 GitHub 로그인이 있습니다. 켜 두고 자리를 비우지 않습니다.

**수업 자료에 Kiro IDE로 적힌 것은 이렇게 바꿔 읽습니다.**

| Kiro IDE | Kiro CLI |
|---|---|
| 채팅창에 적기 | `kiro-cli --v3`를 켜고 적기 |
| `#File`, `#Folder` | `@파일`, `@폴더/` |
| Kiro 패널에서 Steering, Hook 만들기 | 왼쪽 파일 목록의 `labs/.kiro/steering`, `labs/.kiro/hooks`에서 파일을 직접 만들거나 고치기 |
| **Reload Window** | `/quit`으로 끄고 다시 켜기 |
| **Allow** | **Allow once**에서 Enter |
| 채팅을 **Spec** 모드로 바꾸기 | `/spec new 이름` |

**안 될 때**

| 나온 것 | 할 일 |
|---|---|
| `@파일`만 남고 시킬 말이 사라짐 | `@파일`을 앞에 쓴 것입니다.<br>시킬 말을 먼저 쓰고 맨 뒤에 붙입니다 |
| `kiro-cli: command not found` | 터미널을 새로 엽니다.<br>그래도 안 되면 위 [Kiro CLI 로그인](#codespaces에서-kiro-cli-로그인)을 다시 합니다 |
| `unexpected argument '--v3'` | 예전 버전입니다.<br>`kiro-cli update`를 치고 다시 켭니다 |
| `You are not logged in` | 위 [Kiro CLI 로그인](#codespaces에서-kiro-cli-로그인)을 다시 합니다 |
| 규칙이나 Hook이 안 먹음 | `labs` 폴더에서 켰는지, `--v3`를 붙였는지 봅니다.<br>파일을 고친 뒤에는 Kiro를 껐다 켭니다 |

### 새 자료 받기

수업 자료가 바뀌었다고 하면 터미널에서 이렇게 받습니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student
git stash
git pull
```

- `git stash`는 내가 고치거나 실행한 것을 따로 보관하고 원래대로 돌립니다.  
  `.env`의 키와 내가 새로 만든 파일은 그대로 남습니다.
- 보관한 것을 다시 꺼내려면 `git stash pop`을 칩니다.  
  `CONFLICT`가 나오면 같은 파일이 새 자료에서도 바뀐 것입니다.
- 열려 있던 노트북은 탭을 닫았다가 다시 엽니다.

### 2일차에 로컬 모델 받기

2일차 3교시(노트북 2-3)에 로컬 모델 `gemma3:4b`(3.3GB)를 써 봅니다.  
그 전에 받아 둡니다.

1. 남은 공간을 봅니다.  
   `Avail` 칸이 10GB보다 적으면 받지 않고 Gemini로만 합니다.

   ```bash
   df -h /workspaces
   ```

2. 받습니다.

   ```bash
   sudo apt-get update -q && sudo apt-get install -y -q zstd
   curl -fsSL https://ollama.com/install.sh | sh
   nohup ollama serve > ~/.ollama-serve.log 2>&1 &
   sleep 5; ollama pull gemma3:4b
   ```

3. 노트북 2-3이 끝나면 지웁니다.  
   3일차와 4일차에 쓸 자리를 비우는 것입니다.

   ```bash
   ollama rm gemma3:4b
   ```

- 그래픽카드가 없어 답이 느립니다.
- Codespace를 멈췄다 다시 켰으면 `nohup ollama serve`로 시작하는 줄만 다시 칩니다.
- 받지 않아도 됩니다.  
  노트북 2-3의 로컬 모델 셀 두 개만 안내 문구가 나오고, 나머지는 Gemini로 됩니다.

### 3일차와 4일차에 더 할 것

**3일차 2·3·6교시**(노트북 3-2, 3-3, 3-6)에는 임베딩 모델이 필요합니다.  
그 전에 한 번 칩니다(3분쯤).

큰 대화 모델은 받지 않습니다.

```bash
sudo apt-get update -q && sudo apt-get install -y -q zstd
curl -fsSL https://ollama.com/install.sh | sh
nohup ollama serve > ~/.ollama-serve.log 2>&1 &
sleep 5; ollama pull bge-m3
```

**4일차**에는 README의 '4일차 준비' 가운데 `gh auth login`부터 합니다.

- `Failed to copy one-time code to clipboard`가 나와도 정상입니다.  
  화면에 나온 여덟 글자 코드를 직접 넣으면 됩니다.
- Enter를 누르면 코드를 넣는 화면이 새 탭으로 열립니다.

아래 가운데 하나가 나오면 터미널에 `unset GITHUB_TOKEN`을 치고 다시 합니다.

- `The value of the GITHUB_TOKEN environment variable is being used`
- push가 `403`으로 막힘

### 쉴 때와 다시 켤 때

- **쉴 때는 멈춥니다.**  
  https://github.com/codespaces 에서 내 것의 `…` → **Stop codespace**를 누릅니다.
  - 켜 두면 무료 시간이 줄어듭니다.
  - 30분 동안 쓰지 않으면 저절로 멈추고, 파일은 남습니다.
  - 멈춘 채 30일 동안 열지 않으면 저절로 지워집니다.
- **다시 켤 때**(다음 날, 또는 멈춘 뒤)는 쓰던 것을 엽니다.
  1. https://github.com/codespaces 를 열고 GitHub에 로그인합니다.
  2. 목록에서 `dongui-2026-winter-ai-camp-student` 아래에 있는 **내 것의 이름**(예: `super-duper yodel`)을 누릅니다.
     - **Create codespace**나 **New codespace**는 누르지 않습니다.  
       새로 만들면 어제 만든 파일과 키가 없는 빈 것이 열립니다.
  3. 편집기가 나올 때까지 기다립니다.
     - `Codespace is stopped` 같은 화면이 나오면 **Restart codespace**를 누릅니다.
  4. 터미널이 안 보이면 왼쪽 위 메뉴(`≡`) → **터미널 → 새 터미널**을 누릅니다.
  5. 터미널에서 실습 폴더로 갑니다.

     ```bash
     cd ~/dongui-2026-winter-ai-camp-student/labs
     ```

  6. 노트북을 열고 커널이 **dongui-winter-ai-labs (3.12.x)** 인지 봅니다.  
     변수는 비어 있으니 **모두 실행**(Run All)을 다시 누릅니다.
  - 파일, `.env`의 키, 설치한 것은 그대로 있습니다.  
    `setup.sh`는 다시 치지 않습니다.
  - 켜 둔 프로그램은 꺼져 있으니 그날 쓰는 것만 다시 켭니다.

  | 다시 켤 것 | 어디서 | 명령 |
  |---|---|---|
  | Ollama | 아무 폴더 | `nohup ollama serve > ~/.ollama-serve.log 2>&1 &` |
  | 3·4일차 Docker | `labs/day3`이나 `labs/day4` | `docker compose up -d` |
  | 4일차 예측 서버 | labs 폴더 | `bash day4/lambda/deploy_floci.sh`<br>가짜 AWS는 꺼지면 비므로 다시 올립니다.<br>1분쯤 걸립니다 |
  | 서비스 화면 | `~/my-energy-service` | `npm run dev` |
- **과정이 끝나면** 같은 메뉴의 **Delete**로 지웁니다.
  - 안의 파일과 키가 모두 지워집니다.
  - 남길 것은 먼저 내 GitHub 저장소에 올립니다.

## PowerShell로 1일차 노트북만 열기 (Windows, 임시)

WSL이 아직 안 되는데 오늘 노트북은 해야 할 때만 씁니다.  
관리자 권한, WSL, git 없이 됩니다.

- **1일차 노트북(0번, 1-4, 1-5, 1-6)까지만 확인한 방법입니다.**  
  2일차 전에 WSL2를 끝내거나 [브라우저에서 실습하기](#브라우저에서-실습하기-github-codespaces)로 옮깁니다.
- `setup.sh`, `download.sh`, Docker, Kiro CLI는 이 방법으로 쓸 수 없습니다.
- C:에 3GB쯤 필요합니다.

1. PowerShell(관리자 아니어도 됨)에서 uv를 설치하고, **PowerShell 창을 닫았다 새로 엽니다.**

   ```powershell
   powershell -ExecutionPolicy Bypass -c "irm https://astral.sh/uv/install.ps1 | iex"
   ```

2. 실습 자료를 받아 설치합니다(몇 분 걸립니다).

   ```powershell
   cd $HOME
   [Net.ServicePointManager]::SecurityProtocol = 'Tls12'
   Invoke-WebRequest -UseBasicParsing https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student/archive/refs/heads/main.zip -OutFile dongui.zip
   Expand-Archive dongui.zip -DestinationPath .
   cd dongui-2026-winter-ai-camp-student-main\labs
   uv sync --inexact
   uv run python tools/generate_power.py
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   ```

3. `notepad .env`로 파일을 열어 Gemini 키를 넣고 저장합니다([세팅 가이드 4-2](setup-guide.md#4-2-클라우드-llm-api-키-gemini-upstage)).  
   키가 없으면 AI에게 묻는 셀만 `APIConnectionError`로 멈춥니다.
4. JupyterLab을 엽니다.  
   다음부터는 `labs` 폴더에서 이 줄만 칩니다.

   ```powershell
   uv run jupyter lab
   ```

`uv run check.py`가 `Windows에서 직접 실행했습니다`라며 `1단계 실패`로 멈추는 것은 이 방법에서는 정상입니다.

## Kiro 계정 문제

Kiro 계정은 과정을 운영하는 데이톤에서 만들어 줍니다.  
아래 가운데 하나면 글을 남깁니다.

- 비밀번호 메일이 없음
- 링크가 만료됨
- 비밀번호를 잊음
- 월 크레딧이 1,000이 아님

**과정 슬랙 채널**(`#2026_동계_동의대_교육`)에 아래처럼 한 번만 남기고 수업을 계속합니다.

```
Kiro 계정 요청: 이름 / [메일이 안 옴 | 링크 만료 | 비밀번호 초기화 | 크레딧이 다름]
```

이메일 주소와 비밀번호는 채널에 적지 않습니다.
