# 개발환경 세팅 가이드 (Windows 10·11 / macOS)

1일차(12/28)에 함께 진행합니다. 집에서 미리 해 와도 좋습니다.
막히면 손을 들고, 마지막에 `uv run check.py` 결과의 **요약 줄**을 현황판에 붙여 넣어 주세요.

| 단계 | 내용 | 걸리는 시간(대략) |
|---|---|---|
| 1단계 | 기본 환경: Windows는 WSL2(리눅스) 설치, 이어서 공통으로 터미널 설정(zsh·Oh My Zsh·Homebrew·플러그인) | Windows 60~90분 (재부팅 포함), macOS 30~40분 |
| 2단계 | Python(uv)과 실습 저장소 | 15~20분 |
| 3단계 | Kiro IDE·CLI 설치와 로그인, MCP 연결(AWS 지식·브라우저) | 30~40분 |
| 4단계 | LLM: Ollama(로컬)와 모델 받기, Upstage·Gemini API 키 발급 | 25~40분 (인터넷 속도에 따라) |
| 5단계 | AWS CLI, Docker, 실습 데이터 | 20~30분 |

교시 안에 못 끝난 단계는 붙잡고 있지 말고 **5교시(환경 점검)** 에 이어서 합니다. Windows는 **1단계의 WSL2 설치(재부팅 포함)까지 집에서 해 오면** 수업이 훨씬 수월합니다. 모델 내려받기(4단계, 약 4.5GB)가 느리면 건너뛰고 쉬는 시간이나 집에서 받아도 됩니다.

> **Windows 사용자**: 2단계부터는 **모든 명령을 Ubuntu(WSL) 창에서** 실행합니다. PowerShell·명령 프롬프트가 아닙니다.
> 명령 앞의 `$`는 입력하지 않습니다. 회색 상자 안의 명령을 그대로 복사해 붙여 넣으세요.

## 시작 전 확인

- 충전기를 꼭 챙기세요. 저장 공간은 **20GB 이상** 비워 두세요.
- **macOS는 Apple 칩(M1 이후) + macOS 14(Sonoma) 이상**이어야 합니다. 실습 패키지(torch)와 Ollama가 그 이상만 지원합니다. Intel 칩 맥이거나 macOS를 올릴 수 없으면 **수업 전에 강사에게 알려 주세요**.
- **Windows 11은 스마트 앱 컨트롤(Smart App Control)을 확인**하세요. 켜져 있으면 수업에서 쓰는 Kiro IDE가 열리지 않습니다. 확인하는 곳과 선택지는 [Kiro 가이드 3단계](kiro-setup-guide.md#windows-11-설치하기-전에-smart-app-control-확인)에 있습니다. Docker 같은 다른 도구는 막히지 않습니다.
- 내 노트북 메모리 확인
  - Windows: `설정 → 시스템 → 정보 → 설치된 RAM`
  - macOS:  ` → 이 Mac에 관하여 → 메모리`
- Kiro 등록 메일(`no-reply@login.awsapps.com`)이 왔으면 [Kiro 가이드](kiro-setup-guide.md) 1단계(비밀번호 설정)를 먼저 해 두세요. 링크는 1시간 뒤 만료됩니다.

---

## 1단계. 기본 환경

### WSL2가 뭔가요? (Windows 사용자)

**WSL2**(Windows Subsystem for Linux 2)는 Windows 안에서 **진짜 리눅스(Ubuntu)를 함께 돌리는 Windows 기본 기능**입니다. 마이크로소프트가 만들었고 무료입니다.

왜 쓰나요?
- AI·데이터 도구(Python 패키지, Docker, Ollama, Kiro CLI, AWS)는 대부분 **리눅스와 macOS에서 먼저, 가장 잘** 돌아갑니다. Windows에서 바로 설치하면 경로(`C:\` vs `/`), 줄바꿈, 권한 차이로 자주 막힙니다.
- 실제 서비스 서버도 대부분 리눅스입니다. 4일차에 배포하는 AWS Lambda도 리눅스에서 돕니다.
- 그래서 Windows 사용자는 WSL2의 Ubuntu에서, macOS 사용자는 터미널에서 **같은 명령**으로 실습합니다. 가이드의 명령이 하나로 통일됩니다.

어떻게 생겼나요?

```
┌──────────────── Windows ────────────────┐
│  Kiro IDE, 브라우저, 탐색기 (평소처럼)    │
│                                         │
│  ┌──────── WSL2: Ubuntu ────────┐        │
│  │ 터미널 창 하나 = 리눅스 컴퓨터  │        │
│  │ uv · Python · Ollama · 실습 코드 │      │
│  │ 내 폴더: /home/내이름 (~)      │        │
│  └───────────────────────────────┘      │
└─────────────────────────────────────────┘
```

- 가상 머신처럼 리눅스가 따로 돌지만 **켜는 데 몇 초**면 되고, 메모리를 필요한 만큼만 씁니다.
- 시작 메뉴의 **Ubuntu 24.04**(수업용)를 누르면 리눅스 터미널이 열립니다. 이 창이 macOS의 "터미널"과 같은 역할입니다.
- **Windows 브라우저에서 `localhost` 주소로 WSL 안의 프로그램(JupyterLab, Gradio)을 열 수 있습니다.**
- 파일은 서로 볼 수 있습니다. Windows 탐색기 주소창에 `\\wsl$`를 치면 Ubuntu 폴더가 보이고, Ubuntu에서는 `/mnt/c/`가 Windows의 C 드라이브입니다. 단, **실습 폴더는 Ubuntu 쪽(`~`)에 둡니다.** `/mnt/c/` 안에서 실습하면 매우 느립니다.
- "WSL1"은 예전 방식입니다. Docker 등이 안 되니 반드시 **2**인지 확인합니다(아래 6번).

### Windows 10·11 — WSL2 설치

1. **Windows 버전 확인**: `Win + R` → `winver` 입력
   - Windows 11: 그대로 진행
   - Windows 10: **버전 2004 이상(빌드 19041 이상)** 이어야 합니다. 낮으면 Windows 업데이트부터 하세요. 최신(22H2)을 권장합니다.
2. **Windows 업데이트**를 최신으로 해 둡니다(설정 → Windows 업데이트).
3. 시작 메뉴에서 **PowerShell**을 찾아 **마우스 오른쪽 → 관리자 권한으로 실행**:

```powershell
wsl --install Ubuntu-24.04
```

> **버전을 꼭 붙여 주세요(`Ubuntu-24.04`).** 그냥 `wsl --install`만 치면 그때그때 최신 Ubuntu(지금은 26.04)가 깔려서, 수업 자료를 맞춰 둔 24.04와 달라집니다. 모두 같은 버전으로 맞춥니다.
>
> **이미 WSL을 쓰고 있다면** 먼저 아래 [이미 WSL을 쓰고 있다면](#이미-wsl을-쓰고-있다면-수업용-ubuntu-따로-만들기)을 읽으세요. 기존 Ubuntu는 그대로 두고 수업용을 따로 만듭니다.

4. 끝나면 **재부팅**합니다(처음 WSL을 설치한 경우).
5. 재부팅 후 Ubuntu 창이 열리면 **사용자 이름**(영문 소문자)과 **비밀번호**를 정합니다. 비밀번호는 입력해도 화면에 안 보이는 게 정상입니다(`*`도 안 나옴). 그대로 치고 Enter.

> ⚠️ **이 비밀번호는 꼭 기억하세요! 수업 내내 계속 씁니다.**
> - 이 비밀번호가 Ubuntu의 **관리자(`sudo`) 비밀번호**입니다. `sudo ...`로 시작하는 명령(프로그램 설치)을 칠 때마다 `[sudo] password for 내이름:`이라고 묻습니다. Windows 로그인 비밀번호·PIN과는 **별개**입니다.
> - 잊어버리기 쉬우니 **지금 휴대폰 메모 등에 적어 두세요.** 수업 중 잊으면 설치가 멈춥니다.
> - 짧고 쉬운 것도 괜찮습니다(내 노트북 안에서만 씀). 다만 다른 사람에게 알려 주지는 마세요.
> - 잊었다면: 아래 [sudo 비밀번호를 잊었을 때](#sudo-비밀번호를-잊었을-때)를 보고 1분이면 다시 정할 수 있습니다.
6. 확인 — PowerShell에서:

```powershell
wsl -l -v
```

`Ubuntu-24.04`의 `VERSION`이 **2**면 성공입니다.

이후 Ubuntu 창은 **Windows Terminal**에서 탭 옆 `∨` → **Ubuntu-24.04**(또는 시작 메뉴의 Ubuntu 24.04)로 엽니다. 이 가이드에서 "Ubuntu 창"은 모두 이 창입니다.

#### 이미 WSL을 쓰고 있다면 (수업용 Ubuntu 따로 만들기)

예전에 다른 수업·개인 용도로 WSL을 설치했다면, 거기에 이것저것 깔려 있어(다른 Python·conda, 예전 설정) 수업 중에 꼬일 수 있습니다. **기존 것은 그대로 두고, 수업용 Ubuntu 24.04를 하나 더 만듭니다.** 둘은 서로 다른 컴퓨터처럼 따로 움직이고, 기존 파일은 지워지지 않습니다.

1. PowerShell에서 지금 있는 것을 확인합니다.

```powershell
wsl -l -v
```

2. 목록에 따라:

| 목록에 보이는 것 | 할 일 |
|---|---|
| `Ubuntu`, `Ubuntu-22.04` 등 (`Ubuntu-24.04`는 없음) | 위 3번 명령 `wsl --install Ubuntu-24.04` 그대로. `Ubuntu-24.04`가 **새로** 생깁니다 |
| `Ubuntu-24.04`가 이미 있음 | 이름을 붙여 따로 만듭니다: `wsl --update` 후 `wsl --install Ubuntu-24.04 --name dongui`. 이 경우 가이드의 `Ubuntu-24.04`를 모두 `dongui`로 바꿔 읽습니다(창은 Windows Terminal 목록의 **dongui**) |
| `docker-desktop` | Docker가 쓰는 것이라 신경 쓰지 않습니다 |

3. 새 Ubuntu 창이 열리면 사용자 이름·비밀번호를 **새로** 정합니다(위 5번과 같음. 기존 Ubuntu 비밀번호와 따로입니다. 이것도 꼭 적어 두기).
4. 수업용을 기본으로 정합니다. 그러면 `wsl` 명령과 Docker가 이 Ubuntu를 먼저 씁니다.

```powershell
wsl --set-default Ubuntu-24.04
```

5. 이후 모든 실습은 **새 Ubuntu 창**에서 합니다. 터미널 설정 가이드부터 처음 순서대로 진행하세요.

> - 기존 Ubuntu에 Ollama를 설치해 켜 두었다면, 새 Ubuntu에서도 그 Ollama 서버가 보입니다(WSL끼리는 네트워크를 같이 씀). `setup.sh`가 알아서 그것을 쓰니 그대로 두어도 됩니다.
> - Docker Desktop은 설정 → WSL integration에서 **새 Ubuntu도 골라 줘야** 합니다(5단계).
> - 발표(1/15)가 끝난 뒤 수업용 Ubuntu를 지우려면 PowerShell에서 `wsl --unregister Ubuntu-24.04` (안의 파일이 **모두 지워집니다**. 필요한 파일은 먼저 옮기기). 지우기 전에 할 일과 순서는 [정리 가이드](cleanup-guide.md) 3-4에 있습니다.

7. 이어서 [터미널 설정 가이드](terminal-guide.md)를 처음부터 따라 합니다(기본 도구, zsh, Oh My Zsh, Homebrew, 테마, 플러그인). **2단계(uv)보다 먼저** 해야 경로 설정이 꼬이지 않습니다.

**Windows에서 자주 생기는 문제**

| 증상 | 해결 |
|---|---|
| `0x80370102` 오류, "가상 머신 플랫폼을 사용하도록 설정" 안내 | BIOS에서 **가상화(Intel VT-x / AMD SVM)** 를 켜야 합니다. 노트북 제조사마다 방법이 달라 강사와 함께 합니다 |
| `wsl -l -v`의 VERSION이 1 | PowerShell(관리자)에서 `wsl --set-version Ubuntu-24.04 2` |
| `setup.sh`가 `Ubuntu 26.04 입니다`처럼 24.04가 아니라고 함 | 버전 없이 `wsl --install`로 설치한 것. 위 [이미 WSL을 쓰고 있다면](#이미-wsl을-쓰고-있다면-수업용-ubuntu-따로-만들기)대로 `Ubuntu-24.04`를 새로 만들어 씁니다 |
| `wsl --install`이 도움말만 출력 | WSL이 오래된 버전. `wsl --update` 후 다시 `wsl --install Ubuntu-24.04` |
| `--name`을 모른다는 오류 (`Invalid command line argument: --name`) | WSL이 오래된 버전. `wsl --update` 후 다시 |
| 메모리 8GB 노트북에서 느림 | 아래 "WSL 메모리 늘리기" 참고 |
| **sudo 비밀번호를 잊음** (`Sorry, try again`이 3번 나오고 멈춤) | 아래 [sudo 비밀번호를 잊었을 때](#sudo-비밀번호를-잊었을-때) |
| `sudo` 비밀번호를 쳐도 화면에 아무것도 안 나옴 | 정상입니다. 안 보여도 입력되고 있으니 끝까지 치고 Enter |
| `Sudo가 이 컴퓨터에서 사용하지 않도록 설정되어 있습니다` (또는 `sudo`·`apt`를 찾을 수 없음) | **PowerShell**에 친 것입니다. `sudo ...`, `bash ...`, `uv ...` 명령은 모두 **Ubuntu 창**에서 칩니다(프롬프트가 `PS C:\...>`면 PowerShell, `내이름@...:~$` 또는 `➜ ~`면 Ubuntu) |

### sudo 비밀번호를 잊었을 때

비밀번호는 암호화되어 저장되기 때문에 **원래 비밀번호를 찾아볼 방법은 없습니다.** 대신 **새 비밀번호로 다시 정하면** 됩니다. 실습 파일·설치한 프로그램은 그대로입니다.

**이런 화면이면 비밀번호가 틀린 것입니다**

```
[sudo] password for hong:
Sorry, try again.
[sudo] password for hong:
Sorry, try again.
sudo: 3 incorrect password attempts
```

#### Windows (WSL) — 1분

1. 열려 있는 Ubuntu 창은 그대로 두거나 닫아도 됩니다.
2. 시작 메뉴에서 **PowerShell**을 엽니다(관리자 권한 아니어도 됨). 아래를 입력하면 비밀번호 없이 **관리자(root)** 로 Ubuntu에 들어갑니다.

```powershell
wsl -u root
```

   - 기본(`wsl -l -v`에서 `*`)이 수업용이 아니면 이름을 붙입니다: `wsl -d Ubuntu-24.04 -u root` (목록의 `docker-desktop`은 Docker가 쓰는 것이라 무시)
   - 프롬프트가 `root@컴퓨터이름:...#` 처럼 `#`으로 끝나면 들어간 것입니다.

3. 내 Ubuntu **사용자 이름**을 확인합니다(이름도 잊었을 때). 나오는 폴더 이름이 사용자 이름입니다.

```bash
ls /home
```

4. 새 비밀번호를 정합니다. `hong` 자리에 3번에서 본 이름을 넣습니다. 새 비밀번호를 **두 번** 칩니다(화면에 안 보이는 게 정상).

```bash
passwd hong
```

   `passwd: password updated successfully`가 나오면 성공입니다.

5. `exit`로 나와 Ubuntu 창을 다시 열고, 바뀌었는지 확인합니다. 새 비밀번호를 치고 아무 오류가 없으면 끝입니다.

```bash
sudo -v
```

6. **이번엔 꼭 휴대폰 메모 등에 적어 두세요.**

| 증상 | 해결 |
|---|---|
| `wsl -u root`에서 `There is no distribution with the supplied name` | `wsl -l -v`로 이름을 보고 `wsl -d 이름 -u root` |
| `passwd: user 'hong' does not exist` | 이름이 틀림. `ls /home`에 나온 이름 그대로 (영문 소문자) |
| `Password unchanged` / `The passwords do not match` | 두 번 친 비밀번호가 다름. 4번을 다시 |
| `BAD PASSWORD: ...` 경고 | 경고일 뿐이라 그대로 바뀝니다. 그래도 걱정되면 조금 더 길게 |

#### macOS

macOS의 `sudo` 비밀번호는 **맥 로그인 비밀번호**(잠금 화면에서 치는 것)와 같습니다. 따로 정한 것이 없습니다.
로그인 비밀번호까지 잊었다면 Apple 지원 사이트(support.apple.com)에서 "Mac 로그인 암호 재설정"을 검색해 따르거나 강사에게 알려 주세요.

**WSL 메모리 늘리기 (8GB 노트북만, 필요할 때)**

WSL은 기본으로 노트북 메모리의 절반만 씁니다. 로컬 LLM이 너무 느리면 Windows 탐색기 주소창에 `%UserProfile%`을 입력해 열린 폴더에 `.wslconfig` 파일을 만들고 아래 내용을 넣은 뒤, PowerShell에서 `wsl --shutdown` 후 Ubuntu를 다시 엽니다.

```ini
[wsl2]
memory=6GB
```

### macOS — 터미널 준비

1. `Command + Space` → **터미널** 실행
2. [터미널 설정 가이드](terminal-guide.md)를 처음부터 따라 합니다(git, zsh 확인, Oh My Zsh, Homebrew, 테마, 플러그인). **2단계(uv)보다 먼저** 해야 경로 설정이 꼬이지 않습니다.

---

## 2단계. Python(uv)과 실습 저장소

### 빠른 길: setup.sh 한 번 (권장)

git 이름·이메일만 등록하고(아래 3번), 실습 저장소를 받아 `setup.sh`를 실행하면 2단계와 4단계(Ollama 모델), 실습 데이터까지 한 번에 준비됩니다. Windows는 Ubuntu 창, macOS는 터미널에서:

```bash
cd ~
git clone https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student.git
cd dongui-2026-winter-ai-camp-student/labs
bash setup.sh
```

![setup.sh를 실행한 화면. [1/7]부터 차례로 ✅가 붙으며 진행됩니다](img/setup-01-start.jpg)

끝나면 JupyterLab이 브라우저에 뜨고(Windows는 화면에 나온 `http://localhost:8888/...` 주소를 브라우저에 붙여 넣기), 이 터미널은 JupyterLab이 차지합니다. 다음 명령은 **터미널 창(탭)을 하나 더 열어서** 입력하세요. JupyterLab을 끄려면 이 창에서 `Ctrl + C`를 두 번 누릅니다.

`setup.sh`가 하는 일 (여러 번 실행해도 됩니다. 이미 된 단계는 건너뜁니다):

| 단계 | 내용 |
|---|---|
| 1/7 컴퓨터 확인 | macOS / WSL2 구분, WSL1·Git Bash·`/mnt/c` 안에서 실행하면 멈추고 안내, 메모리·저장 공간, curl·git |
| 2/7 Python·pip 확인 | 컴퓨터에 원래 있던 `python3`·`pip` 버전을 **확인만** 하고 건드리지 않음. 켜져 있는 conda·가상환경은 설치 동안만 무시 |
| 3/7 uv | 없으면 설치(관리자 암호 필요 없음), 오래됐으면 업데이트 |
| 4/7 실습 패키지 | Python 3.12와 패키지를 `labs/.venv`에만 설치. Python 버전·pip·핵심 패키지를 실제로 불러와 확인. 깨진 `.venv`는 새로 만듦 |
| 5/7 실습 데이터 | 수업용 전력 데이터 생성, `.env` 파일 만들기 |
| 6/7 Ollama와 로컬 모델 | Ollama가 꺼져 있으면 켜고, **내 사양(GPU·메모리)에 맞는 모델을 추천**해 받기(보통 `gemma3:4b`·`bge-m3`, 약 4.5GB), 실제로 답을 받아 GPU·CPU 중 어디서 도는지와 속도 표시. Docker 확인. 모델과 GPU가 무엇인지는 4단계에서 설명합니다 |
| 7/7 점검 | `uv run check.py --quick` 결과 출력 → JupyterLab 실행 |

- 처음엔 5~30분 걸립니다(대부분 모델 내려받기). 인터넷이 느리면 `SKIP_MODELS=1 bash setup.sh`로 모델을 건너뛰고 나중에 다시 실행합니다.
- 7/7 점검에서 Kiro·API 키·Docker가 `[실패]`로 나오는 건 3~5단계를 아직 안 해서입니다. 정상입니다.

![setup.sh가 끝난 화면. 3단계(Kiro)가 [실패], API 키가 [주의]인 것은 아직 안 한 단계라서 정상. 마지막 ✅ 줄이 나오면 성공](img/setup-02-end.jpg)

- 멈추면 화면의 `❌` 메시지와 같은 폴더의 **`setup.log`** 파일을 강사에게 보여 주세요.
- Ollama가 없다면 setup.sh가 설치 방법을 알려 줍니다(4-1 참고). 설치 후 `bash setup.sh`를 다시 실행하면 모델을 받습니다. 다시 실행할 때 JupyterLab이 이미 켜져 있으면 **새로 띄우지 않고 쓰던 주소를 알려 줍니다**(브라우저에서 쓰던 창을 그대로 쓰면 됩니다).

**setup.sh가 멈출 때**

| 메시지 | 해결 |
|---|---|
| `Git Bash(또는 MSYS)에서 실행했습니다` | 수업용 **Ubuntu-24.04** 창(Windows Terminal 탭 옆 `∨`, 또는 시작 메뉴의 Ubuntu 24.04)을 열고 그 창에서 실행 |
| `WSL 1에서 실행 중입니다` | PowerShell(관리자)에서 `wsl --set-version Ubuntu-24.04 2` (이름이 다르면 `wsl -l -v`로 확인해 그 이름으로) |
| `Windows 드라이브(/mnt/c/...) 안에서 실행했습니다` | `cd ~` 후 저장소를 다시 받기 (화면 안내 그대로) |
| `'curl'(또는 git) 명령이 없습니다` | Ubuntu: `sudo apt update && sudo apt install -y curl git` / macOS: `xcode-select --install` |
| `uv 설치에 실패했습니다`, `패키지 설치(uv sync)에 실패했습니다` | 인터넷(학교 Wi-Fi 로그인 등) 확인 후 다시 실행. 받은 것은 이어서 받습니다 |
| `저장 공간이 ...GB 남았습니다` | 공간을 비우고 다시 실행 (권장 20GB) |
| `일부 패키지를 불러오지 못했습니다` | `rm -rf .venv` 후 `bash setup.sh` |
| `uv가 설치되어 있지만 실행되지 않습니다` | 화면의 `rm -f ...` 명령 실행 후 다시 |
| 끝났는데 새 창에서 `uv: command not found` | 터미널(Ubuntu 창)을 닫았다 다시 열기 |

**Python을 따로 설치하지 않아도 됩니다**

| | 위치 | 바뀌는 것 |
|---|---|---|
| 컴퓨터에 원래 있는 Python (macOS 3.9, Ubuntu 3.10·3.12 등) | `/usr/bin/python3` | 그대로 둡니다 |
| 실습용 Python 3.12 | uv가 관리 (`~/.local/share/uv`) | 새로 받습니다. 관리자 암호 필요 없음 |
| 실습 패키지, 실습용 pip | `labs/.venv/` | 여기에만 설치합니다 |

- 터미널에서 `python3 --version`을 치면 실습 뒤에도 원래 버전이 나옵니다. 정상입니다.
- 그래서 실습 명령은 항상 **`uv run ...`** 으로 시작합니다. 그냥 `python3 ...`이나 `pip install ...`을 치면 원래 있던 Python으로 실행되어 `SyntaxError`, `No module named ...`, `externally-managed-environment` 같은 오류가 납니다.
- 패키지를 더 설치하고 싶으면 `labs` 폴더에서 `uv pip install 패키지이름`. (`setup.sh`를 다시 실행해도 지워지지 않습니다. 저장소 파일은 바뀌지 않아 `git pull`도 문제없습니다)
- JupyterLab·Kiro 노트북 안에서는 신경 쓸 필요가 없습니다. 노트북은 `labs/.venv`의 Python 3.12로 돕니다.

아래 1~6은 setup.sh가 하는 일을 하나씩 직접 하는 방법입니다. setup.sh가 끝났다면 3번(git 등록)만 하고 3단계로 넘어가세요.

### 직접 하기

1. uv 설치 (Windows는 Ubuntu 창, macOS는 터미널):

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

2. **터미널(Ubuntu 창)을 닫았다가 다시 열고** 확인:

```bash
uv --version
```

3. git에 내 이름·이메일 등록(팀 프로젝트용):

```bash
git config --global user.name "홍길동"
git config --global user.email "내이메일@example.com"
```

4. 실습 저장소 받기:

```bash
cd ~
git clone https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student.git
cd dongui-2026-winter-ai-camp-student/labs
```

> **Windows**: 반드시 WSL 홈(`~`)에 받으세요. `/mnt/c/...`(Windows 드라이브)에 받으면 매우 느립니다.

5. 실습 패키지 설치(처음 한 번, 수 분 걸림):

```bash
uv sync --inexact
```

6. 점검:

> **Python 파일은 항상 `uv run ...`으로 실행하세요.** `python3 check.py`처럼 실행하면 노트북에 원래 깔린 오래된 Python(예: 3.9)이 쓰여 오류가 납니다. `check.py`는 이 경우 "Python 버전이 너무 낮습니다"라는 안내를 띄우고 멈춥니다.

```bash
uv run check.py --quick
```

1·2단계가 `OK`면 성공입니다. 아직 안 한 3~5단계는 `실패`·`주의`로 나오는 게 정상입니다.

---

## 3단계. Kiro IDE·CLI

[Kiro 설치·로그인 가이드](kiro-setup-guide.md)를 따라 합니다.

- **IDE**: Windows·macOS용 설치 파일로 설치 (Windows도 IDE는 Windows에 설치)
- **CLI**: Windows는 **Ubuntu 창에서**, macOS는 터미널에서 설치
- 둘 다 **Your Organization → IAM Identity Center**로 로그인
- **Windows**: IDE 로그인 뒤 가이드 3단계 끝의 **"Kiro가 Ubuntu(WSL2)를 쓰게 맞추기"**(실습 폴더 열기, 터미널 기본값을 Ubuntu로)까지 합니다. 안 하면 Kiro가 명령을 PowerShell에서 실행해 `uv`를 찾지 못합니다
- **Node.js 설치와 MCP 연결**(Kiro 가이드 6단계: `aws-knowledge`, `playwright`)은 **4교시에** 합니다(4단계 Ollama·API 키, 5단계 Docker와 함께). 3교시에는 로그인까지 합니다

확인(`node`와 `mcp list` 두 줄은 4교시에 MCP를 연결한 뒤):

```bash
kiro-cli whoami
node --version            # v20 이상
kiro-cli mcp list         # aws-knowledge, playwright가 보이면 OK
```

---

## 4단계. LLM (Ollama · Upstage · Gemini)

### LLM이 뭔가요?

**LLM**(Large Language Model, 큰 언어 모델)은 글을 아주 많이 읽고 **"다음에 올 조각"을 맞히도록 배운 모델**입니다. 글로 물으면 글로 답합니다. ChatGPT와 Gemini가 LLM입니다. 원리는 2일차 3교시에 배우고, 오늘은 쓸 수 있게 준비만 합니다.

왜 두 가지를 쓰나요?

LLM은 **어디서 계산하느냐**에 따라 둘로 나뉩니다. 이 과정은 둘 다 씁니다.

| | 로컬 LLM | 클라우드 LLM |
|---|---|---|
| 계산하는 곳 | 내 노트북 | 회사의 큰 컴퓨터. 질문을 인터넷으로 보내면 답만 돌아옵니다 |
| 이 과정에서 쓰는 것 | Ollama + `gemma3` | Gemini, Upstage |
| 좋은 점 | 무료입니다. 인터넷이 없어도 되고, 데이터가 밖으로 나가지 않습니다 | 더 큰 모델을 돌려 대체로 더 정확합니다 |
| 아쉬운 점 | 모델이 작아 사실을 틀릴 때가 있습니다 | API 키가 필요하고, 무료로 쓰는 양에 한도가 있습니다 |
| 언제 쓰나 | 연습, 초안 | 정확해야 하는 리포트·설명 |

그래서 무엇을 받나요?

| 받는 것 | 무엇인가요 | 어디에 쓰나요 |
|---|---|---|
| **Ollama** | 모델이 아닙니다. 모델 파일을 내려받아 내 노트북에서 **돌려 주는 프로그램**입니다 | 아래 두 모델을 실행 |
| `gemma3:4b` | 질문에 **답을 쓰는** 모델(LLM) 파일입니다. 약 3.3GB. 메모리가 작은 노트북은 더 가벼운 `gemma3:1b`를 받습니다 | 2일차부터 LLM 실습 |
| `bge-m3` | 답을 쓰지 않고 **글을 숫자 묶음으로 바꾸기만** 하는 모델 파일입니다. 약 1.2GB | 3일차 문서 찾기 |
| Gemini·Upstage **API 키** | 클라우드 LLM을 쓸 때 내는 출입증입니다 | 정확해야 하는 리포트 |

### 4-1. Ollama와 로컬 모델(gemma3)

Ollama는 모델이 아니라, 모델 파일을 내려받아 내 노트북에서 돌려 주는 프로그램입니다. 동영상 재생 프로그램과 동영상 파일을 떠올리면 됩니다. 재생 프로그램이 Ollama이고, 파일이 `gemma3:4b`입니다. 그래서 Ollama를 먼저 설치하고, 그다음에 모델 파일을 받습니다. 한 번 받아 두면 인터넷·API 키 없이 씁니다.

#### 설치

| Windows (Ubuntu 창) | macOS |
|---|---|
| `sudo apt install -y zstd && curl -fsSL https://ollama.com/install.sh \| sh` | https://ollama.com/download 에서 **Download manually**를 눌러 앱(.dmg)을 받아 설치하고 실행 |

![Ollama 다운로드 화면(macOS). 앱은 회색 명령 상자 아래 Download manually에서 받습니다](img/setup-03-ollama-download.jpg)

#### 모델 이름 읽는 법 (`gemma3:4b`의 `4b`가 뭔가요?)

모델 이름은 `이름:크기`로 읽습니다. `gemma3`는 구글이 공개한 모델의 이름이고, `4b`는 크기입니다. 버전이 아닙니다.

모델은 숫자가 아주 많이 담긴 파일입니다. 이 숫자 하나하나를 **파라미터**라고 부릅니다. `4b`는 그 숫자가 **약 40억 개**라는 뜻입니다(b는 billion, 10억. 정확히는 약 39억 개).

| 이름 | 모델 속 숫자(파라미터) | 내려받는 파일 | 필요한 메모리(CPU로 돌릴 때) | 특징 |
|---|---|---|---|---|
| `gemma3:1b` | 약 10억 개 | 약 0.8GB | 약 2GB | 가장 가볍습니다. 이미지는 못 읽습니다 |
| `gemma3:4b` | 약 40억 개 | 약 3.3GB | 약 4GB | 수업 기준 모델입니다. 한국어·이미지 |
| `gemma3:12b` | 약 120억 개 | 약 8.1GB | 약 14GB | 더 똑똑하지만 무겁고 느립니다 |

- **숫자가 많을수록** 잘 답하지만, 파일이 크고 메모리를 많이 쓰고 느립니다.
- **메모리가 넉넉해야 하는 까닭**: 모델은 쓸 때 파일을 통째로 메모리에 올립니다. 그래서 메모리가 작은 노트북은 `gemma3:1b`를 추천받습니다.
- **`4b`와 4GB는 다른 단위입니다.** `4b`는 숫자의 개수이고, GB는 파일·메모리의 크기입니다. Ollama로 받는 `gemma3:4b` 파일은 숫자 하나를 1바이트 안팎으로 줄여 담습니다. 그래서 약 39억 개가 약 3.3GB 파일이 됩니다(1GB는 약 10억 바이트).
- 다른 모델의 3B·7B도 같은 식으로 읽습니다(약 30억 개, 약 70억 개). 대문자 B도 같은 뜻이고, M은 million(100만)입니다.
- 표의 GB 값은 대략입니다. 이 숫자들이 무슨 일을 하는지는 6교시(AI·머신러닝 기초)에 봅니다.

#### 내 컴퓨터에 맞는 모델 고르기 (자동)

내 노트북 사양을 몰라도 됩니다. **실습 폴더에서 아래 한 줄**이면 사양을 읽어 모델을 추천해 줍니다(`setup.sh`도 같은 것을 자동으로 실행해 추천 모델을 받습니다).

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
uv run python -m common.hardware --test
```

화면 예시 (16GB 노트북, 내장 그래픽만 있는 경우):

```
== 내 컴퓨터 사양 ==
  운영체제  Windows (WSL2 · Ubuntu 24.04 LTS)
  CPU       Intel Core i5-1235U (12코어)
  메모리    컴퓨터 전체 16GB 중 WSL이 쓰는 몫 7.7GB
  그래픽    Intel(R) Iris(R) Xe Graphics (내장) ← 로컬 LLM에는 안 씀

== 추천 모델 ==
  ✅ gemma3:4b  (수업 기준 모델. 한국어·이미지, 내려받기 약 3.3GB)
     실행 장치: CPU
  ...
== 실제로 답 받아 보기 (gemma3:4b) ==
  실행 장치: CPU 100% · 속도 초당 9.5토큰
  ✅ 수업에 충분한 속도입니다
```

화면 읽는 법

- **메모리 "WSL이 쓰는 몫 7.7GB"**: Windows는 메모리의 절반쯤만 WSL(Ubuntu)에 내줍니다. 그래서 16GB 노트북이 7.7GB로 나옵니다. 정상입니다. 모델은 이 몫 안에서 돕니다.
- **실행 장치 CPU·GPU**: CPU는 컴퓨터의 기본 계산 장치이고, GPU(그래픽카드)는 같은 계산을 한꺼번에 많이 하는 장치입니다. LLM은 글 한 조각을 낼 때마다 모델 속 숫자 수십억 개로 계산합니다. 그래서 GPU가 있으면 훨씬 빠르고, 없으면 CPU가 대신 계산합니다. 수업 모델은 CPU로도 충분합니다.
- **속도 "초당 9.5토큰"**: 토큰은 LLM이 글을 읽고 쓰는 단위(글 조각)입니다. 한글은 대략 두 글자에 1토큰꼴이라, 초당 9.5토큰이면 1초에 스무 글자 가까이 써 냅니다. 토큰은 2일차 3교시에 자세히 배웁니다.

**GPU는 Ollama가 알아서 씁니다.** 따로 설정할 것이 없습니다.

| 내 컴퓨터 | 계산하는 곳 | 추천 |
|---|---|---|
| NVIDIA 그래픽카드 (RTX·GTX, 전용 메모리 6GB 이상) | GPU (가장 빠름) | `gemma3:4b`. 전용 메모리 11GB 이상이면 `gemma3:12b`도 선택 가능 |
| NVIDIA 그래픽카드 (전용 메모리 4GB 정도) | GPU 일부 + CPU | `gemma3:4b` |
| 맥 Apple 칩 (M1 이후) | 내장 GPU | 메모리 8GB 이상 `gemma3:4b`(16GB 이상이면 `gemma3:12b`도 선택), 8GB 미만 `gemma3:1b` |
| 내장 그래픽만 있는 Windows 노트북 (Intel Iris·UHD, AMD Radeon 내장) | CPU (WSL에서는 내장 그래픽을 못 씀) | WSL 몫 메모리 4GB 이상 `gemma3:4b`, 그보다 작으면 `gemma3:1b` |

- `--test` 결과가 느리다고 나오면(초당 4토큰 미만) 한 단계 작은 모델을 권합니다.
- 모델을 바꾸려면: `uv run python -m common.hardware --use gemma3:1b` (`.env`에 적고 내려받음). 열어 둔 실습 노트북은 커널(노트북의 코드를 실제로 실행해 주는 프로그램)을 다시 시작해야 반영됩니다. 기본(자동 추천)으로 돌아가려면 `.env`의 `OLLAMA_MODEL=` 뒤를 비우고 `bash setup.sh`.
- `gemma3:1b`는 이미지를 못 읽습니다. 이미지 실습은 Gemini 키로 합니다.
- NVIDIA 그래픽카드가 있는데 "로컬 LLM에는 안 씀"으로 나오면: Windows에서 **NVIDIA 드라이버를 최신으로** 업데이트 → PowerShell에서 `wsl --shutdown` → Ubuntu 다시 열기. WSL 안에는 드라이버를 따로 설치하지 않습니다.

직접 받으려면 `ollama pull gemma3:4b`(약 3.3GB) 또는 `ollama pull gemma3:1b`(약 0.8GB)입니다.

#### 임베딩 모델 받기 (3일차 RAG용, 약 1.2GB)

`bge-m3`는 질문에 답하는 모델이 아닙니다. 글을 숫자 묶음으로 바꾸기만 합니다. 이 일을 임베딩(embedding)이라고 하고, 이런 모델을 임베딩 모델이라고 부릅니다. 뜻이 비슷한 글은 숫자도 가깝게 나옵니다. 그래서 많은 문서 가운데 질문과 뜻이 비슷한 부분을 찾을 수 있습니다. 3일차에 공장 문서(요금 규정, 설비 매뉴얼)를 찾아서 답하는 실습(RAG)에 쓰고, 오늘은 받아 두기만 합니다.

```bash
ollama pull bge-m3
```

#### 확인

`gemma3:4b` 자리에는 **위에서 추천받은 모델 이름**을 씁니다(`gemma3:1b`를 추천받았다면 `ollama run gemma3:1b ...`). 추천과 다른 모델 이름을 그대로 치면 그 모델(4b는 3.3GB)을 새로 받습니다. 모델 이름을 몰라도 되는 확인은 `uv run python -m common.hardware --test`입니다.

```bash
ollama run gemma3:4b "공장 전력 데이터를 분석할 때 먼저 볼 것을 한 문장으로 알려 줘"
```

![ollama run 결과. 한국어 답이 한 문장 나오면 성공](img/setup-04-ollama-run.jpg)

답이 나오면 성공입니다. 대화 모드에 들어갔다면 `/bye`로 나옵니다.

> 컴퓨터를 켜고 **처음 묻는 답은 30초~1분 넘게** 걸릴 수 있습니다(모델 파일을 메모리·GPU에 올리는 시간). 두 번째부터는 빠릅니다.

| 증상 | 해결 |
|---|---|
| `could not connect to ollama` (Windows) | Ubuntu 창을 하나 더 열어 `ollama serve`를 실행해 둔 채로 다시 시도 |
| `could not connect to ollama` (macOS) | Ollama 앱을 실행(메뉴 막대에 라마 아이콘) |
| 답이 너무 느림 | `uv run python -m common.hardware --test`로 속도 확인 → `uv run python -m common.hardware --use gemma3:1b`. 브라우저 탭과 다른 프로그램도 닫기 |

작은 로컬 모델은 빠르고 무료지만 사실을 틀리게 말할 때가 있습니다. 정확한 답이 필요한 리포트·설명은 아래 클라우드 API(Gemini, Upstage)를 씁니다.

### 4-2. 클라우드 LLM API 키 (Upstage, Gemini)

클라우드 LLM은 회사의 큰 컴퓨터에서 돕니다. 그래서 실습 코드가 인터넷으로 질문을 보내고 답을 받아 옵니다. 이렇게 프로그램이 다른 회사의 서비스를 불러 쓰는 창구를 **API**라고 합니다. **API 키**는 그 창구에서 누가 쓰는지 알려 주는 출입증(긴 글자열)입니다. 실습 코드는 질문을 보낼 때마다 이 키를 함께 보냅니다. 키는 코드가 아니라 `.env`라는 설정 파일에 적어 둡니다. 코드에 직접 쓰면 코드를 공유할 때 키도 같이 새기 때문입니다.

둘 다 가입만 하면 무료로 쓸 수 있습니다. **둘 다** 발급해 두면 한쪽 한도가 차도 바로 바꿔 쓸 수 있습니다.

| 서비스 | 특징 | 키 발급 |
|---|---|---|
| **Upstage (Solar)** | 한국어 글을 잘함(이미지 실습은 Gemini 사용). 신규 가입 시 무료 크레딧. 크레딧을 다 쓰면 키가 멈춥니다(`403` 오류). 그때는 Gemini를 씁니다 | https://console.upstage.ai/api-keys |
| **Google Gemini** (기본) | 한국어 + **이미지** 이해. Google 계정으로 바로 발급. 무료 등급은 1분에 15번까지 보낼 수 있습니다(2026년 12월 기준). 넘으면 실습 코드가 잠깐 기다렸다가 이어서 합니다 | https://aistudio.google.com/apikey |

1. 위 주소에서 각각 로그인 → **API 키 만들기** → 키를 복사합니다.

   ![Google AI Studio의 API 키 화면. 오른쪽 위 "API 키 만들기"를 누릅니다(키 값은 가렸습니다)](img/setup-05-gemini-apikey.jpg)

   !["새 키 만들기" 창. 이름은 그대로 두고 "키 만들기" → 만들어진 키를 복사](img/setup-06-gemini-create.jpg)

2. 실습 폴더에서 설정 파일을 만듭니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
cp -n .env.example .env     # setup.sh를 했다면 이미 있어서 아무 일도 안 일어납니다(덮어쓰지 않음)
```

3. `.env` 파일을 열어 키를 붙여 넣습니다(따옴표 없이).

```
UPSTAGE_API_KEY=발급받은키
GEMINI_API_KEY=발급받은키
```

4. 확인:

```bash
uv run python -m common.llm --provider upstage "한 문장으로 인사해 줘"
uv run python -m common.llm --provider gemini "한 문장으로 인사해 줘"
```

> **API 키는 비밀번호와 같습니다.** 다른 사람에게 보내거나 GitHub에 올리지 마세요(`.env`는 git에 올라가지 않게 설정돼 있습니다).
> 무료 등급은 보낸 내용이 서비스 개선에 쓰일 수 있으니, 실습 데이터는 **집계한 숫자만** 보냅니다.

---

## 5단계. AWS CLI, Docker, 실습 데이터

### AWS CLI 설치

**Windows (Ubuntu 창)**

```bash
cd ~
curl "https://awscli.amazonaws.com/awscli-exe-linux-$(uname -m).zip" -o awscliv2.zip   # 대부분 x86_64, ARM 노트북은 aarch64
unzip -q awscliv2.zip && sudo ./aws/install --update && rm -rf aws awscliv2.zip
aws --version
```

**macOS (터미널)**

```bash
cd ~
curl "https://awscli.amazonaws.com/AWSCLIV2.pkg" -o AWSCLIV2.pkg
sudo installer -pkg AWSCLIV2.pkg -target / && rm AWSCLIV2.pkg
aws --version
```

자격 증명(`aws configure`)은 AWS 계정을 안내받은 뒤 설정합니다. 지금은 설치만 합니다.

### Docker 설치

Docker는 프로그램을 실행 환경째 묶어(이미지) 어디서나 똑같이 실행하게 해 주는 도구입니다. 3일차에는 DB(데이터베이스, 데이터를 표로 저장해 두고 필요한 것만 꺼내 쓰는 프로그램. PostgreSQL이 그 가운데 하나입니다)를 띄우는 데 쓰고, 4일차에는 이미지를 만들어 AWS에 서버리스로 배포해 봅니다.

| Windows | macOS |
|---|---|
| https://www.docker.com/products/docker-desktop/ 에서 **Docker Desktop for Windows** 설치 → 아래 **WSL 연결 켜기** | 같은 주소에서 **Docker Desktop for Mac**(Apple 칩 / Intel 칩 중 내 맥에 맞는 것) 설치. 따로 켤 것 없음 |

**WSL 연결 켜기 (Windows만, 처음 한 번)** — 이걸 안 하면 Ubuntu 창에서 `docker` 명령이 안 보입니다. macOS는 할 일이 없습니다.

1. Docker Desktop 오른쪽 위 **톱니바퀴(Settings)** → 오른쪽 목록에서 **WSL integration**
2. **Enable integration with additional distros** 칸을 눌러 수업용 **Ubuntu-24.04**를 고릅니다(칸 안에 `UBUNTU-24.04`가 보이면 됨. `--name dongui`로 만들었다면 `dongui`)
   - 기존에 쓰던 `Ubuntu`도 Docker를 쓰고 싶으면 같이 골라도 됩니다. `docker-desktop`은 고르지 않습니다
   - 위의 *Enable integration with my default WSL distro* 스위치는 켜져 있든 꺼져 있든 괜찮습니다
3. 아래 **Apply & Restart Engine** 클릭 (엔진이 다시 켜질 때까지 잠깐 기다림)
4. 열려 있던 Ubuntu 창을 **모두 닫고 새로 열어** 아래 확인 명령을 칩니다. 창을 새로 열지 않으면 `permission denied` 오류가 납니다

![Docker Desktop 설정 → WSL integration. Enable integration with additional distros에서 Ubuntu(수업용은 Ubuntu-24.04)를 고르고 Apply & Restart Engine을 누릅니다](img/setup-10-docker-wsl.jpg)

설치 후 Docker Desktop을 실행해 두고, Ubuntu 창(Windows) 또는 터미널(macOS)에서 확인합니다.

```bash
docker --version
docker run --rm hello-world      # "Hello from Docker!" 가 나오면 성공
```

![docker 확인 화면. Hello from Docker!가 보이면 성공](img/setup-07-docker.jpg)

| 증상 | 해결 |
|---|---|
| `Cannot connect to the Docker daemon` | Docker Desktop 앱이 켜져 있는지 확인 |
| (Windows) `permission denied while trying to connect to the docker API at unix:///var/run/docker.sock` | WSL 연결을 켜기 **전에** 열어 둔 Ubuntu 창이라 권한이 아직 반영 안 됨. Ubuntu 창을 **모두 닫고 새로 열기**. 그래도 같으면 PowerShell에서 `wsl --shutdown` 후 Ubuntu 다시 열기 |
| (Windows) 잘 되던 `docker`가 갑자기 `command not found`, 또는 Ubuntu 창을 열 때 `compinit: no such file or directory: .../vendor-completions/_docker` 경고 | Docker Desktop과 Ubuntu의 연결이 끊긴 것. Docker Desktop을 **완전히 종료**(작업 표시줄 오른쪽 고래 아이콘 → Quit)하고 다시 실행 → Ubuntu 창을 새로 열기. 그래도 같으면 PowerShell에서 `wsl --shutdown` 후 Docker Desktop 실행 → Ubuntu 열기 |
| (Windows) `explorer.exe .`·`powershell.exe` 등이 `MZ: not found` 또는 `Exec format error`로 안 됨 | WSL이 Windows 프로그램을 실행하는 설정이 풀린 것. PowerShell에서 `wsl --shutdown` 후 Ubuntu 다시 열기 |
| (Windows) Ubuntu에서 `docker` 명령을 못 찾음 | 위 **WSL 연결 켜기**에서 Ubuntu가 골라져 있는지 확인 → Apply → Ubuntu 창 새로 열기 |
| 노트북이 많이 느려짐 | 실습하지 않을 때는 `bash cleanup.sh`(labs 폴더)로 컨테이너를 끄고 Docker Desktop을 종료. 자세한 것은 [정리 가이드](cleanup-guide.md) 1절 |

### 실습 데이터

수업용 전력 데이터는 내려받지 않고 **직접 만듭니다**(약 20초). 누가 만들어도 똑같은 데이터가 나옵니다.
**`setup.sh`를 돌렸다면 이미 만들어져 있어 건너뜁니다**(`ls data/power`로 확인). 지웠거나 다시 만들 때만 아래를 실행합니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
uv run python tools/generate_power.py
```

`labs/data/power/` 에 아래 파일이 생깁니다.

| 파일 | 내용 |
|---|---|
| `power_1h.parquet` | 설비 13대, 1시간 단위 (2024.12 ~ 2025.4) |
| `power_1min.parquet` | 설비 13대, 1분 단위 |
| `power_5s_sample.parquet` | 하루치 5초 단위 (센서 원본 모양) |
| `anomalies.csv` | 일부러 넣어 둔 이상 구간의 정답표 |
| `production_daily.csv` | 생산 설비별 일일 생산량 |
| `equipment.csv` | 설비 목록과 설명 |

**데이톤 실제 데이터**(같은 형식)는 프로젝트 때 씁니다. 강사가 안내하는 링크로 받아 `labs/data/power_daton/`에 둡니다. 교육용으로 받은 데이터라 외부에 올리지 않습니다.

---

## 실습 노트북 여는 법

실습은 Jupyter 노트북(`.ipynb`)으로 합니다. 여기서 노트북은 컴퓨터가 아니라, 설명과 코드를 한 화면에 담은 실습 파일입니다. 편한 방법 하나를 고르세요. 둘 다 같은 실습 환경(`labs/.venv`)을 씁니다.

### 방법 1. 브라우저 (JupyterLab)

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
uv run jupyter lab
```

브라우저가 열리면 왼쪽 목록에서 노트북을 엽니다. 셀을 고르고 **Shift + Enter**로 실행합니다. 끝낼 때는 터미널에서 `Ctrl + C`.

![JupyterLab에서 00_check_notebook을 실행한 화면. "실습 환경(.venv) 사용: True"가 보이면 준비 완료](img/setup-08-jupyterlab.jpg)

> Windows(WSL)에서 브라우저가 자동으로 안 열리면, 터미널에 나온 `http://localhost:8888/lab?token=...` 주소를 Windows 브라우저에 붙여 넣습니다.

### 방법 2. Kiro IDE

1. **확장 설치** (처음 한 번): Kiro 왼쪽 확장(Extensions) 메뉴에서 **Python**(ms-python)과 **Jupyter**(ms-toolsai)를 검색해 설치합니다. 터미널로 하려면(macOS 터미널, Windows는 PowerShell):

```bash
kiro --install-extension ms-python.python
kiro --install-extension ms-toolsai.jupyter
```

> macOS에서 `kiro: command not found`가 나오면 확장 메뉴에서 설치하면 됩니다(또는 Kiro에서 `Cmd + Shift + P` → `Shell Command: Install 'kiro' command in PATH` 후 터미널을 다시 엽니다).

2. **Restricted Mode(제한 모드) 끄기** (처음 한 번): Kiro는 처음 여는 폴더를 제한 모드로 열어 Python·Jupyter 확장을 꺼 둡니다. 실습 중 계속 뜨지 않게 꺼 둡니다.
   - `Cmd/Ctrl + ,` 로 설정 열기 → 검색창에 `workspace trust` → **Security › Workspace › Trust: Enabled** 체크 해제
   - 설정 파일로 하려면 Kiro 사용자 설정(`settings.json`)에 `"security.workspace.trust.enabled": false` 를 넣습니다.
   - 이 설정은 Kiro로 여는 **모든 폴더**에 적용됩니다. 출처를 모르는 저장소를 열 때는 조심하고, 발표(1/15)가 끝난 뒤 다시 켜도 됩니다([정리 가이드](cleanup-guide.md) 4절).
3. Kiro에서 **`labs` 폴더**를 엽니다(File → Open Folder).
4. 확장을 방금 설치했다면 `Cmd/Ctrl + Shift + P` → **Developer: Reload Window** 로 창을 다시 불러옵니다.
5. `00_check_notebook.ipynb`를 열고 오른쪽 위 **Select Kernel** → **Python Environments...** → **`.venv`** 를 고릅니다.
6. 셀을 **Shift + Enter**로 실행해 `실습 환경(.venv) 사용: True`가 나오면 완료입니다. 막히면 같은 화면에서 Kiro 채팅으로 바로 질문할 수 있습니다.

![Kiro IDE에서 labs 폴더를 열고 00_check_notebook을 실행한 화면(Windows). 왼쪽이 파일 목록, 오른쪽 위에 고른 커널 이름이 보입니다](img/setup-09-kiro-notebook.jpg)

| 증상 | 해결 |
|---|---|
| 커널 목록에 "Install Python"만 보임 | 화면 아래 **Restricted Mode** 표시가 있으면 2번(제한 모드 끄기)을 하고 Reload Window |
| 확장을 설치했는데 커널 목록이 비어 있음 | Reload Window |
| 목록에 `.venv`가 없음 | 터미널에서 `uv sync --inexact` 후 Reload Window. 그래도 없으면 `Python: Select Interpreter` → Enter interpreter path → `labs/.venv/bin/python` |

> **Windows**: Kiro IDE는 Windows에, 실습 폴더는 WSL(Ubuntu) 안에 있습니다.
> - Kiro IDE에서 File → Open Folder → 주소창에 `\\wsl.localhost\Ubuntu-24.04\home\내이름\dongui-2026-winter-ai-camp-student\labs` 를 넣어 엽니다(`내이름`은 Ubuntu 사용자 이름. Ubuntu 창에서 `explorer.exe .`를 치면 지금 폴더가 탐색기로 열려 주소를 복사할 수 있습니다).
> - 폴더를 열자마자 **"An Invalid Python interpreter is selected"** 알림이 뜨면 닫습니다. 실습용 Python은 Ubuntu 안에 있어 Windows 쪽에서는 못 쓴다는 뜻이고, 아래 방법으로 실행하면 됩니다.
> - 이렇게 열면 **파일 보기·고치기, Kiro 채팅, Steering, Specs**는 그대로 됩니다.
> - **노트북 실행**: Windows에서는 위 5번의 **Python Environments...** 에 `.venv`가 나오지 않습니다("Install Python"만 보임). 대신 Ubuntu에서 켠 JupyterLab에 연결합니다.
>   1. Ubuntu 창에서 `cd ~/dongui-2026-winter-ai-camp-student/labs && uv run jupyter lab --no-browser` 를 실행하고, 화면에 나온 `http://localhost:8888/lab?token=...` 주소를 복사합니다. 이 창은 켜 둡니다.
>   2. Kiro에서 노트북 오른쪽 위 **Select Kernel** → **Existing Jupyter Server...** → 복사한 주소를 붙여 넣고 Enter → 이름을 묻는 칸은 비운 채 Enter → **Python 3 (ipykernel)** 을 고릅니다.
>   3. 셀을 실행해 `실습 환경(.venv) 사용: True`가 나오면 됩니다. 위 그림이 이렇게 실행한 화면입니다. 번거로우면 **방법 1(브라우저)** 을 써도 같습니다.
>
>   ![Select Kernel을 누르면 나오는 목록. Windows에서는 Existing Jupyter Server...를 고릅니다](img/setup-11-kiro-kernel.jpg)
>
> - **터미널과 Kiro가 실행하는 명령**: [Kiro 가이드 3단계 'Windows: Kiro가 Ubuntu(WSL2)를 쓰게 맞추기'](kiro-setup-guide.md#windows-kiro가-ubuntuwsl2를-쓰게-맞추기)대로 터미널 기본값을 **Ubuntu-24.04 (WSL)** 로 바꿔 둡니다. 그래야 Kiro가 `uv`·`aws`·`npm`을 Ubuntu에서 실행합니다(안 바꾸면 PowerShell에서 실행해 못 찾습니다).
> - **Hook**: Kiro는 Hook 명령을 터미널 기본값과 상관없이 Windows 쪽에서 실행합니다. 그래서 2일차에는 `forecast-check.json` 대신 **`forecast-check-windows.json`** 을 켭니다(Ubuntu로 넘겨 실행하는 명령이 들어 있습니다).

## 마지막 점검

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
uv run check.py
```

맨 아래 **요약** 줄을 현황판에 붙여 넣습니다. 예:

```
my-laptop · wsl2 · 1단계 OK | 2단계 OK | 3단계 OK | 4단계 OK | 5단계 주의
```

- `실패`가 있으면 맨 아래에 빨간 **[실패] 문제가 있습니다** 줄이 나옵니다. 그 단계의 `→` 안내를 따라 고친 뒤 다시 실행하세요. 해결이 안 되면 화면 전체를 캡처해 강사에게 보여주세요.
- `주의`는 대부분 지금은 괜찮습니다(예: AWS 자격 증명, 데이터 미배포).

## 다 끝났다면 — 자율 실습

노트북 **`day1/1_05_missions.ipynb`** 를 엽니다(JupyterLab 왼쪽 파일 목록에서 `day1` → `1_05_missions.ipynb`. 여는 법은 위 "실습 노트북 여는 법"). 미션 세 개가 들어 있고, 셀을 위에서부터 실행하면 됩니다.

1. **미션 A. LLM과 대화하기**: 같은 질문을 로컬 모델(Ollama로 돌리는 gemma3)과 클라우드 모델(Gemini·Upstage)에 보내 답과 걸린 시간을 비교하기. 키가 없는 쪽은 안내 문구만 나오고 넘어갑니다
2. **미션 B. Kiro에게 그래프 코드 시키기**: 노트북에 적힌 문장을 Kiro 채팅창에 붙여 넣어 설비별 평균 전력 막대그래프 코드를 받고, 새 셀에서 실행하기
3. **미션 C. 숫자 → LLM 요약 → 웹 화면**: 설비를 고르면 한 주 사용량을 집계하고 LLM이 요약해 주는 화면(Gradio)을 띄우기
4. 옆 사람이 막혀 있으면 도와주세요. 가장 빠른 도움이 됩니다.
