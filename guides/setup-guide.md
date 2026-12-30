# 개발환경 세팅 가이드 (Windows 10·11 / macOS)

> **수업은 브라우저로 합니다. 3일차부터는 [내 실습 서버](stuck-guide.md#내-실습-서버로-실습하기), 1일차와 2일차는 Codespaces입니다.**  
> Codespaces로 하는 방법은 [브라우저에서 실습하기](stuck-guide.md#브라우저에서-실습하기-github-codespaces)에 있고, 설치할 것이 없습니다.
>
> 이 문서는 **내 노트북에 직접 설치해서 하고 싶은 사람**만 봅니다.  
> WSL2를 이미 설정했으면 [3일차부터 WSL2로 실습하기](#3일차부터-wsl2로-실습하기)로 바로 갑니다.  
> 4-2(Gemini 키 만들기)는 Codespaces에서도 같습니다.

막히면 [막혔을 때](stuck-guide.md)의 순서대로 풉니다.  
안 되는 것이 있어도 수업을 계속하는 길이 거기 있습니다.

마지막에 `uv run check.py` 결과의 **요약 줄**을 과정 슬랙 채널(`#2026_동계_동의대_교육`)에 붙여 넣어 주세요.  
질문도 그 채널에 올리거나, 강사(`강사_김한성`)에게 DM(1:1 메시지)으로 보냅니다.

| 단계 | 수업 | 내용 | 걸리는 시간(대략) | 끝났다는 표시 |
|---|---|---|---|---|
| 1 | 2교시 | 기본 환경<br>Windows는 WSL2(리눅스) 설치<br>공통: **큰 파일 내려받기 걸어 두기**(`download.sh`)<br>공통: 터미널 설정(zsh·Oh My Zsh·Homebrew·플러그인) | Windows<br>60 ~ 90분<br>(재부팅 포함)<br>macOS<br>30 ~ 40분 | `brew --version`에<br>버전이 나옴 |
| 2 | 3교시 | Python(uv)과 실습 저장소 | 15~20분 | `✅ 실습 Python 환경 준비 끝`<br>줄이 나옴 |
| 3 | 3교시<br>(MCP는 4·5교시) | Kiro IDE·CLI 설치와 로그인<br>MCP 연결(AWS 지식·브라우저) | 30~40분 | `kiro-cli whoami`에<br>로그인 정보가 나옴 |
| 4 | 4교시 | LLM: 2교시에 걸어 둔 모델 확인<br>Gemini·Upstage API 키 만들기와 확인(노트북 1-4) | 20~30분 | 노트북 1-4의 2절에서<br>`gemini`가 ✅ |
| 5 | 4교시(Docker, 데이터 확인)<br>5교시(AWS CLI, 4일차 준비) | AWS CLI, Docker, 실습 데이터, GitHub·Vercel 가입 | 40~50분 | `Hello from Docker!`<br>줄이 나옴 |

한 단계의 표시가 나오면 슬라이드로 돌아옵니다.

4교시는 할 일이 많습니다.  
이 순서로 합니다.

| 언제 | 할 일 |
|---|---|
| 4교시에 꼭 | ① 2교시에 걸어 둔 모델이 다 받아졌는지 보기(4-1. 아직이면 기다리지 않고 다음으로)<br>② Gemini 키와 노트북 1-4의 2절(4-2)<br>③ Docker(5단계)<br>④ Kiro에 `aws-knowledge` MCP 연결([Kiro 가이드 6-2](kiro-setup-guide.md#6-2-mcp-등록--kiro-cli)의 첫 줄)<br>⑤ 실습 데이터 확인(`ls ~/dongui-2026-winter-ai-camp-student/labs/data/power`) |
| 5교시에 이어서 | ① AWS CLI(5단계)<br>② Node.js와 `playwright` MCP(Kiro 가이드 6-1 ~ 6-3)<br>③ `bash download.sh` 한 번 더(Docker 이미지와 화면 패키지)<br>④ GitHub·Vercel 가입([4일차 준비 ①](../labs/day4/README.md#4일차-준비-1일차에-함께)) |
| 시간이 남으면 | Upstage 키(4-2의 ②) |

교시 안에 못 끝난 단계는 붙잡고 있지 말고 **5교시(환경 점검)** 에 이어서 합니다.  
내려받기는 점심시간과 쉬는 시간에도 이어지게 창을 열어 둡니다.

**오전에 못 왔으면** 2단계가 아니라 1단계부터 합니다.  
Windows는 [WSL2 설치](#windows-1011--wsl2-설치), macOS는 [터미널 준비](#macos--터미널-준비)입니다.

이어서 [터미널 가이드](terminal-guide.md)를 3번(Homebrew)까지만 하고(4·5번은 나중에), 이 가이드 2단계로 옵니다.  
6교시에는 손을 멈추고 듣고, 남은 것은 아래 표의 순서로 합니다.

오늘 다 못 끝냈으면 급한 것부터 이 순서로 합니다.  
Upstage 키는 없어도 수업을 모두 할 수 있습니다.

| 언제까지 | 끝낼 것 |
|---|---|
| 2일차(내일) | Kiro 로그인, Ollama와 `gemma3`, Gemini 키 |
| 3일차 | `bge-m3`, Docker |
| 3일차 끝(12/30) | AWS CLI, Node.js, `bash download.sh` 두 번째, GitHub·Vercel 가입 |
| 4일차 4교시 | MCP 연결 |

> **Windows 사용자**: 2단계부터는 **모든 명령을 WSL2(Ubuntu) 터미널에서** 실행합니다.  
> PowerShell·명령 프롬프트가 아닙니다.
>
> 명령 앞의 `$`는 입력하지 않습니다.  
> 회색 상자 안의 명령을 그대로 복사해 붙여 넣으세요.

## 시작 전 확인

- 충전기를 꼭 챙기세요.
- 저장 공간은 **20GB 이상** 비워 두세요.
  - Windows에서 아래에 해당하면 설치하기 전에 [다른 드라이브에 설치하기](#다른-드라이브에-설치하기-c가-좁거나-재부팅하면-초기화되는-pc)를 봅니다.
    - C:가 좁고 다른 드라이브(D:, E: 등)가 있습니다.
    - 재부팅하면 C:가 초기화되는 PC입니다.
- **macOS는 Apple 칩(M1 이후) + macOS 15(Sequoia) 이상**을 권합니다.
  - macOS 14(Sonoma)도 실습 패키지와 Ollama는 됩니다.
  - 하지만 Homebrew와 Docker Desktop의 지원이 끝나 설치가 막힐 수 있습니다.
  - 14라면 `시스템 설정 → 일반 → 소프트웨어 업데이트`에서 올립니다(1시간쯤 걸릴 수 있어 점심시간에 걸어 둡니다).
  - Intel 칩 맥이거나 macOS를 올릴 수 없으면 **[브라우저에서 실습하기](stuck-guide.md#브라우저에서-실습하기-github-codespaces)로 합니다**.
- **Windows 11은 스마트 앱 컨트롤(Smart App Control)을 확인**하세요.
  - 켜져 있으면 수업에서 쓰는 Kiro IDE가 열리지 않습니다.
  - 확인하는 곳과 선택지는 [Kiro 가이드 3단계](kiro-setup-guide.md#windows-11-설치하기-전에-smart-app-control-확인)에 있습니다.
  - Docker 같은 다른 도구는 막히지 않습니다.
- 내 노트북 메모리 확인
  - Windows: `설정 → 시스템 → 정보 → 설치된 RAM`
    - Docker Desktop의 최소 사양이 8GB입니다.  
      4GB PC는 처음부터 [브라우저에서 실습하기](stuck-guide.md#브라우저에서-실습하기-github-codespaces)로 합니다.
  - macOS: 화면 왼쪽 위 사과 메뉴 → `이 Mac에 관하여 → 메모리`
- Kiro 등록 메일(`no-reply@login.awsapps.com`)이 왔으면 [Kiro 가이드](kiro-setup-guide.md) 1단계(비밀번호 설정)를 먼저 해 두세요.  
  링크는 1시간 뒤 만료됩니다.

---

## 1단계. 기본 환경

### WSL2가 뭔가요? (Windows 사용자)

**WSL2**(Windows Subsystem for Linux 2)는 Windows 안에서 **진짜 리눅스(Ubuntu)를 함께 돌리는 Windows 기본 기능**입니다.  
마이크로소프트가 만들었고 무료입니다.

왜 쓰나요?
- AI·데이터 도구는 대부분 **리눅스와 macOS에서 먼저, 가장 잘** 돌아갑니다.  
  Python 패키지, Docker, Ollama, Kiro CLI, AWS가 그렇습니다.  
  Windows에서 바로 설치하면 경로(`C:\` vs `/`), 줄바꿈, 권한 차이로 자주 막힙니다.
- 실제 서비스 서버도 대부분 리눅스입니다.  
  4일차에 만드는 예측 서버도 리눅스에서 돕니다.
- 그래서 Windows 사용자는 WSL2의 Ubuntu에서, macOS 사용자는 터미널에서 **같은 명령**으로 실습합니다.  
  가이드의 명령이 하나로 통일됩니다.

어떻게 생겼나요?

```
Windows
├─ Kiro IDE, 브라우저, 탐색기 (평소처럼)
└─ WSL2: Ubuntu (터미널 창 하나 = 리눅스 컴퓨터)
   ├─ uv · Python · Ollama · 실습 코드
   └─ 내 폴더: /home/내이름 (~)
```

- 가상 머신처럼 리눅스가 따로 돌지만 **켜는 데 몇 초**면 되고, 메모리를 필요한 만큼만 씁니다.
- 시작 메뉴의 **Ubuntu 24.04**(수업용)를 누르면 리눅스 터미널이 열립니다.  
  이 창이 macOS의 "터미널"과 같은 역할입니다.
- **Windows 브라우저에서 `localhost` 주소로 WSL 안의 프로그램(JupyterLab, Gradio)을 열 수 있습니다.**  
  `localhost`는 내 컴퓨터 자신을 가리키는 주소입니다.
- 파일은 서로 볼 수 있습니다.
  - Windows 탐색기 주소창에 `\\wsl$`를 치면 Ubuntu 폴더가 보입니다.
  - Ubuntu에서는 `/mnt/c/`가 Windows의 C 드라이브입니다.
  - 단, **실습 폴더는 Ubuntu 쪽(`~`)에 둡니다.**
  - `/mnt/c/` 안에서 실습하면 매우 느립니다.
- "WSL1"은 예전 방식입니다.  
  Docker 등이 안 되니 반드시 **2**인지 확인합니다(아래 6번).
- 더 보기: [Linux용 Windows 하위 시스템이란? (Microsoft)](https://learn.microsoft.com/ko-kr/windows/wsl/about)

### Windows 10·11 — WSL2 설치

1. **Windows 버전 확인**: `Win + R` → `winver` 입력
   - Windows 11: **23H2(빌드 22631) 이상**
   - Windows 10: **22H2(빌드 19045)**
   - 낮으면 **3번 명령을 치기 전에** [Windows 버전이 낮을 때](#windows-버전이-낮을-때-wsl을-찾을-수-없음)를 먼저 합니다.  
     Windows 10 빌드가 19041보다 낮으면 `wsl --install`이 아예 되지 않습니다.
   - 19041 ~ 19044는 WSL은 되지만 Docker Desktop이 안 됩니다([Docker 공식 문서](https://docs.docker.com/desktop/setup/install/windows-install/)).
2. **Windows 업데이트**를 최신으로 해 둡니다(설정 → Windows 업데이트).
3. 시작 메뉴에서 **PowerShell**을 찾아 **마우스 오른쪽 → 관리자 권한으로 실행**:

```powershell
wsl --install -d Ubuntu-24.04
```

> **버전을 꼭 붙여 주세요(`Ubuntu-24.04`).**  
> 그냥 `wsl --install`만 치면 그때그때 최신 Ubuntu(지금은 26.04)가 깔립니다.
>
> 그러면 수업 자료를 맞춰 둔 24.04와 달라집니다.  
> 모두 같은 버전으로 맞춥니다.
>
> **이미 WSL을 쓰고 있다면** 먼저 아래 [이미 WSL을 쓰고 있다면](#이미-wsl을-쓰고-있다면-수업용-ubuntu-따로-만들기)을 읽으세요.  
> 기존 Ubuntu는 그대로 두고 수업용을 따로 만듭니다.
>
> **C:가 좁거나 재부팅하면 초기화되는 PC라면** 이 명령 대신 [다른 드라이브에 설치하기](#다른-드라이브에-설치하기-c가-좁거나-재부팅하면-초기화되는-pc)의 명령을 칩니다.

4. 끝나면 **재부팅**합니다(처음 WSL을 설치한 경우).
5. 재부팅 후 WSL2(Ubuntu) 터미널이 열리면 **사용자 이름**(영문 소문자)과 **비밀번호**를 정합니다.
   - 비밀번호는 입력해도 화면에 안 보이는 게 정상입니다(`*`도 안 나옴).
   - 그대로 치고 Enter.

> ⚠️ **이 비밀번호는 꼭 기억하세요! 수업 내내 계속 씁니다.**
> - 이 비밀번호가 Ubuntu의 **관리자(`sudo`) 비밀번호**입니다.
>   - `sudo ...`로 시작하는 명령(프로그램 설치)을 칠 때마다 `[sudo] password for 내이름:`이라고 묻습니다.
>   - Windows 로그인 비밀번호·PIN과는 **별개**입니다.
> - 잊어버리기 쉬우니 **지금 휴대폰 메모 등에 적어 두세요.**  
>   수업 중 잊으면 설치가 멈춥니다.
> - 짧고 쉬운 것도 괜찮습니다(내 노트북 안에서만 씀).  
>   다만 다른 사람에게 알려 주지는 마세요.
> - 잊었다면: 아래 [sudo 비밀번호를 잊었을 때](#sudo-비밀번호를-잊었을-때)를 보고 1분이면 다시 정할 수 있습니다.
6. 확인 — PowerShell에서:

```powershell
wsl -l -v
```

`Ubuntu-24.04`의 `VERSION`이 **2**면 성공입니다.

이후 WSL2(Ubuntu) 터미널은 **Windows Terminal**에서 엽니다.  
탭 옆 `∨` → **Ubuntu-24.04**를 누릅니다(또는 시작 메뉴의 Ubuntu 24.04).

이 가이드에서 "WSL2(Ubuntu) 터미널"은 모두 이 창입니다.

7. 이어서 [터미널 설정 가이드](terminal-guide.md)를 처음부터 따라 합니다.  
   기본 도구, **큰 파일 내려받기 걸어 두기**, zsh, Oh My Zsh, Homebrew, 테마, 플러그인 순서입니다.  
   **2단계(uv)보다 먼저** 해야 경로 설정이 꼬이지 않습니다.

#### Windows 버전이 낮을 때 (`wsl`을 찾을 수 없음)

PowerShell에서 `wsl`로 시작하는 명령이 모두 이렇게 멈추면 여기를 봅니다.

```
'wsl' 용어가 cmdlet, 함수, 스크립트 파일 또는 실행할 수 있는 프로그램 이름으로 인식되지 않습니다.
The term 'wsl' is not recognized as the name of a cmdlet, function, script file, or operable program.
```

**`wsl --update`를 쳐도 같은 오류가 납니다.**  
이 PC에 `wsl` 명령 자체가 없기 때문입니다.

먼저 PowerShell에서 빌드 번호와 메모리를 봅니다.

```powershell
$v = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'; "빌드 $($v.CurrentBuild).$($v.UBR)"
"메모리 {0:N0}GB" -f ((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB)
```

| 나온 것 | 할 일 |
|---|---|
| 메모리 4GB | Windows를 올려도 Docker Desktop의 최소 사양(8GB)에 못 미칩니다. [브라우저에서 실습하기](stuck-guide.md#브라우저에서-실습하기-github-codespaces)로 합니다 |
| 빌드 19041 미만 (1909 = 18363 등) | 아래 순서로 Windows를 **22H2(19045)** 로 올립니다 |
| 빌드 19041 ~ 19044 | WSL은 설치할 수 있습니다. Docker를 쓰려면 아래 순서로 22H2까지 올립니다 |
| 빌드 19045 이상인데 `wsl`이 없음 | [Windows 기능 켜기](#windows-기능-켜기-windows-1011-wsl2와-docker가-안-켜질-때)를 하고 재부팅한 뒤 다시 칩니다 |

**Windows 10을 22H2로 올리기**

1. 중요한 파일을 백업하고 충전기를 꽂습니다.
2. https://www.microsoft.com/ko-kr/software-download/windows10 에서 **지금 업데이트**를 눌러 업데이트 도우미를 받아 실행합니다.
   - 관리자 권한이 필요합니다.  
     권한이 없으면 브라우저에서 실습합니다.
   - 오래 걸리고 여러 번 재부팅합니다.  
     수업 중에 하지 말고 **쉬는 시간이나 수업 뒤에** 겁니다.
3. `winver`에 **22H2(빌드 19045)** 가 나오면 위 3번 명령(`wsl --install -d Ubuntu-24.04`)부터 이어서 합니다.

그동안 수업은 이렇게 따라옵니다.

- 5일 내내 쓸 환경: [브라우저에서 실습하기](stuck-guide.md#브라우저에서-실습하기-github-codespaces)
- 오늘 노트북만 급하면: [PowerShell로 1일차 노트북만 열기](stuck-guide.md#powershell로-1일차-노트북만-열기-windows-임시)

> Windows 10은 2025년 10월 14일에 무료 보안 업데이트가 끝났습니다.  
> 내 노트북이 Windows 11을 지원하면 과정이 끝난 뒤 올리는 것을 권합니다.

#### 이미 WSL을 쓰고 있다면 (수업용 Ubuntu 따로 만들기)

예전에 다른 수업·개인 용도로 WSL을 설치했다면 이것저것 깔려 있습니다(다른 Python·conda, 예전 설정).  
그래서 수업 중에 꼬일 수 있습니다.

**기존 것은 그대로 두고, 수업용 Ubuntu 24.04를 하나 더 만듭니다.**

둘은 서로 다른 컴퓨터처럼 따로 움직이고, 기존 파일은 지워지지 않습니다.

1. PowerShell에서 지금 있는 것을 확인합니다.

```powershell
wsl -l -v
```

2. 목록에 따라:

| 목록에 보이는 것 | 할 일 |
|---|---|
| `Ubuntu`, `Ubuntu-22.04` 등 (`Ubuntu-24.04`는 없음) | 위 3번 명령 `wsl --install -d Ubuntu-24.04` 그대로. `Ubuntu-24.04`가 **새로** 생깁니다 |
| `Ubuntu-24.04`가 이미 있음 | 이름을 붙여 따로 만듭니다: `wsl --update` 후 `wsl --install -d Ubuntu-24.04 --name dongui`. 이 경우 가이드의 `Ubuntu-24.04`를 모두 `dongui`로 바꿔 읽습니다(창은 Windows Terminal 목록의 **dongui**) |
| `docker-desktop` | Docker가 쓰는 것이라 신경 쓰지 않습니다 |

3. 새 WSL2(Ubuntu) 터미널이 열리면 사용자 이름·비밀번호를 **새로** 정합니다(위 5번과 같음).
   - 기존 Ubuntu 비밀번호와 따로입니다.
   - 이것도 꼭 적어 둡니다.
4. 수업용을 기본으로 정합니다.  
   그러면 `wsl` 명령과 Docker가 이 Ubuntu를 먼저 씁니다.

```powershell
wsl --set-default Ubuntu-24.04
```

5. 이후 모든 실습은 **새 WSL2(Ubuntu) 터미널**에서 합니다.  
   터미널 설정 가이드부터 처음 순서대로 진행하세요.

> - 기존 Ubuntu에 Ollama를 설치해 켜 두었다면, 새 Ubuntu에서도 그 Ollama 서버가 보입니다(WSL끼리는 네트워크를 같이 씀).  
>   `setup.sh`가 알아서 그것을 쓰니 그대로 두어도 됩니다.
> - Docker Desktop은 설정 → WSL integration에서 **새 Ubuntu도 골라 줘야** 합니다(5단계).
> - 발표(1/15)가 끝난 뒤 수업용 Ubuntu를 지우려면 PowerShell에서 `wsl --unregister Ubuntu-24.04`를 칩니다.
>   - 안의 파일이 **모두 지워집니다**.
>   - 필요한 파일은 먼저 옮깁니다.
>   - 지우기 전에 할 일과 순서는 [정리 가이드](cleanup-guide.md) 3-4에 있습니다.

#### 다른 드라이브에 설치하기 (C:가 좁거나, 재부팅하면 초기화되는 PC)

드라이브가 둘 이상인 PC에서만 봅니다.  
C:에 20GB 넘게 남아 있고 재부팅해도 그대로인 내 노트북이면 건너뜁니다.

**⓪ 쓸 드라이브 고르기.**  
PowerShell에서 아래를 치면 쓸 수 있는 드라이브가 나옵니다.

- C:가 아니고, `NTFS`이고, 남은 용량이 20GB를 넘는 것을 고릅니다.
- 여러 개면 가장 많이 남은 것으로 합니다.
- USB와 외장 디스크는 쓰지 않습니다(느리고, 빠지면 Ubuntu가 멈춥니다).  
  외장 SSD는 목록에 나올 수 있으니 꽂은 것이 있으면 뽑고 칩니다.
- C:만 나오면 이 방법은 쓸 수 없습니다.  
  C:를 비우거나 [브라우저에서 실습](stuck-guide.md#브라우저에서-실습하기-github-codespaces)합니다.

```powershell
Get-Volume | Where-Object { $_.DriveLetter -and $_.DriveType -eq 'Fixed' } | Format-Table DriveLetter, FileSystemType, @{ n='남은GB'; e={ [int]($_.SizeRemaining/1GB) } }
```

아래 명령은 모두 첫 줄이 `$D = "D:"`입니다.  
**고른 드라이브가 E:면 `$D = "E:"`, F:면 `$D = "F:"`로 이 글자만 고쳐서** 상자를 통째로 붙여 넣습니다.

PowerShell 창을 새로 열 때마다 첫 줄부터 다시 칩니다.

**① 처음부터 다른 드라이브에 설치하기.**  
위 3번 명령 대신 PowerShell(관리자)에서:

```powershell
$D = "D:"                                          # 내가 고른 드라이브로 고치기
wsl --update                                       # --location 을 쓰려면 새 WSL 이 필요합니다
wsl --install -d Ubuntu-24.04 --location "$D\WSL\Ubuntu-24.04"
```

탐색기에서 그 드라이브의 `WSL\Ubuntu-24.04` 폴더에 `ext4.vhdx`가 보이면 된 것입니다.  
**이 파일 하나가 내 Ubuntu 전체**입니다.

실습 폴더, 모델, `.env`의 키가 모두 이 안에 있습니다.  
쓰는 만큼 저절로 커지니(최대 1TB) 크기를 미리 정하지 않아도 됩니다([Microsoft: 디스크 공간](https://learn.microsoft.com/ko-kr/windows/wsl/disk-space)).

이 파일을 지우거나 옮기지 않습니다.

**② 이미 C:에 설치했으면 옮기기.**  
하던 일을 저장하고 Docker Desktop을 종료(작업 표시줄 오른쪽 고래 아이콘 → Quit)한 뒤 PowerShell에서:

```powershell
$D = "D:"                                          # 내가 고른 드라이브로 고치기
wsl --shutdown                                     # 모든 Ubuntu 가 꺼집니다
wsl --manage Ubuntu-24.04 --move "$D\WSL\Ubuntu-24.04"
```

`다른 프로세스가 파일을 사용 중`(`ERROR_SHARING_VIOLATION`)이 나오면 Ubuntu가 아직 켜져 있는 것입니다.  
WSL2(Ubuntu) 터미널과 Kiro를 닫고 `wsl --shutdown`부터 다시 합니다.

`--move`를 모른다고 하면 `wsl --update`를 먼저 합니다.

**③ Docker Desktop의 큰 파일도 옮기기.**  
Docker Desktop을 설치한 뒤(5단계)에 합니다.

1. **Settings → Resources → Advanced → Disk image location**을 엽니다.
2. 고른 드라이브의 폴더(예: `D:\Docker`, `E:\Docker`)를 고르고 **Apply**를 누릅니다.

프로그램은 C:에 남고, 용량이 큰 이미지와 데이터가 옮겨집니다.

#### 재부팅하면 C:가 초기화되는 PC (학교 실습실 등)

학교 실습실 PC에는 껐다 켜면 C:를 처음 상태로 되돌리는 프로그램이 깔려 있기도 합니다.  
그런 PC에서는 C:에 설치한 것이 다음 날 모두 사라집니다.

**될 수 있으면 내 노트북으로 합니다.**  
그 PC로 해야 하면 아래 순서입니다.

1. **먼저 확인합니다(큰 파일을 받기 전에).**
   - 바탕 화면과 **다른 드라이브마다**(D:, E:, F: 등 보이는 대로) 빈 폴더를 하나씩 만들고 재부팅합니다.
   - 폴더가 **남아 있는 드라이브**가 쓸 수 있는 드라이브입니다.
   - 모두 사라졌으면 이 PC에는 아무것도 남길 수 없으니 [브라우저에서 실습하기](stuck-guide.md#브라우저에서-실습하기-github-codespaces)로 합니다.
   - 바탕 화면 것까지 남아 있으면 초기화되는 PC가 아닙니다.
2. **WSL이 이미 켜져 있는지 봅니다.**  
   PowerShell에서 `wsl --version`을 칩니다.

   - 버전이 나오면 3번으로 갑니다.
   - 안 나오면 WSL을 새로 켜야 하는데, 켜려면 재부팅이 필요하고 재부팅하면 다시 꺼집니다.  
     이때는 실습실 관리자에게 초기화를 잠깐 풀고 WSL을 설치해 달라고 하거나, 브라우저에서 실습합니다.
3. **남는 드라이브에 Ubuntu를 설치합니다.**
   - 위 ①의 상자입니다.
   - 사용자 이름과 비밀번호를 정한 뒤, **WSL2(Ubuntu) 터미널에서** 이 한 줄을 쳐 둡니다.
   - 다시 연결했을 때 내 계정으로 열리게 합니다.

```bash
grep -q '^\[user\]' /etc/wsl.conf || printf '\n[user]\ndefault=%s\n' "$(whoami)" | sudo tee -a /etc/wsl.conf
```

4. **다시 연결하는 파일을 만들어 둡니다.**
   - PowerShell에서 칩니다.
   - 고른 드라이브의 `WSL` 폴더에 `reconnect.bat`이 생깁니다.

```powershell
$D = "D:"                                          # 내가 고른 드라이브로 고치기
Set-Content -Encoding ascii "$D\WSL\reconnect.bat" '@echo off', 'wsl --import-in-place Ubuntu-24.04 "%~dp0Ubuntu-24.04\ext4.vhdx"', 'wsl -d Ubuntu-24.04 --cd ~'
```

5. **Docker Desktop 대신 Ubuntu 안에 Docker를 설치합니다.**  
   Docker Desktop은 C:에 깔려 매번 사라지지만, 이렇게 하면 Ubuntu와 함께 남습니다([Docker 공식 설치 스크립트](https://docs.docker.com/engine/install/ubuntu/#install-using-the-convenience-script)).

   - WSL2(Ubuntu) 터미널에서 치고, 창을 닫았다 새로 엽니다.
   - 설치 중에 `WSL DETECTED: We recommend using Docker Desktop`이 나와도 그대로 두면 20초 뒤 이어집니다.
   - 가이드의 'Docker Desktop을 켭니다'는 건너뜁니다.  
     Ubuntu를 열면 같이 켜집니다.

```bash
curl -fsSL https://get.docker.com -o /tmp/get-docker.sh && sudo sh /tmp/get-docker.sh
sudo usermod -aG docker $USER      # sudo 없이 docker 를 쓰게. 창을 새로 열어야 적용됩니다
```

6. **재부팅한 날에는 `reconnect.bat`을 두 번 누릅니다.**
   - 탐색기에서 고른 드라이브의 `WSL` 폴더에 있습니다.
   - `wsl -l -v`에 `Ubuntu-24.04`가 없어도 파일은 그대로라, 어제 상태로 WSL2(Ubuntu) 터미널이 열립니다.
   - 이 파일은 자기가 있는 자리에서 찾으므로 드라이브 글자가 바뀌어도 됩니다(D:였던 것이 E:로 보여도 그대로).
   - `wsl --install`을 다시 하지 않습니다.

| 다시 연결한 뒤 | 이렇게 합니다 |
|---|---|
| 이름이 `root@`로 나옴 | 3번의 `grep` 줄을 안 친 것. PowerShell에서 `wsl --manage Ubuntu-24.04 --set-default-user 내이름` |
| 실습 폴더, 모델, `.env`, Kiro CLI 로그인, Docker 데이터 | 모두 `ext4.vhdx` 안에 있어 그대로입니다 |
| Kiro IDE(Windows 프로그램) | C:에 있어 사라집니다. 날마다 다시 설치하거나, Ubuntu의 **Kiro CLI**와 브라우저 JupyterLab으로 합니다 |
| 바탕 화면, 다운로드 폴더, 브라우저 로그인 | 사라집니다. 남길 파일은 Ubuntu의 `~`나 고른 드라이브에 둡니다 |
| `reconnect.bat`에 "이미 있음"이라고 나옴 | 이번에는 초기화되지 않은 것. Ubuntu는 그대로 열립니다 |

7. **여럿이 쓰는 PC라면** 그 드라이브의 파일을 다른 사람도 열 수 있습니다.
   - 수업이 끝나는 날 만든 것을 GitHub에 올렸는지 봅니다.
   - `wsl --unregister Ubuntu-24.04`로 지웁니다(`ext4.vhdx`까지 지워집니다).
   - [API 키도 지웁니다](cleanup-guide.md).

**Windows에서 자주 생기는 문제**

| 증상 | 해결 |
|---|---|
| PowerShell에서 `'wsl' 용어가 ... 인식되지 않습니다` (`The term 'wsl' is not recognized`) | Windows 버전이 낮거나 WSL 기능이 없는 것. `wsl --update`로는 안 풀립니다. 위 [Windows 버전이 낮을 때](#windows-버전이-낮을-때-wsl을-찾을-수-없음) |
| `0x80370102` 오류, "가상 머신 플랫폼을 사용하도록 설정" 안내 | BIOS(컴퓨터를 켤 때 여는 기본 설정 화면)에서 **가상화(Intel VT-x / AMD SVM)** 를 켜고, [Windows 기능](#windows-기능-켜기-windows-1011-wsl2와-docker가-안-켜질-때)도 켜야 합니다. 가상화는 컴퓨터 안에서 다른 컴퓨터를 하나 더 돌리게 해 주는 CPU 기능이고, WSL2가 이것을 씁니다. 순서는 [BIOS에서 가상화 켜기](stuck-guide.md#bios에서-가상화-켜기-windows-0x80370102) |
| `wsl -l -v`의 VERSION이 1 | PowerShell(관리자)에서 `wsl --set-version Ubuntu-24.04 2` |
| `setup.sh`가 `Ubuntu 26.04 입니다`처럼 24.04가 아니라고 함 | 버전 없이 `wsl --install`로 설치한 것. 위 [이미 WSL을 쓰고 있다면](#이미-wsl을-쓰고-있다면-수업용-ubuntu-따로-만들기)대로 `Ubuntu-24.04`를 새로 만들어 씁니다 |
| Ubuntu를 내려받다가 몇 분째 그대로임 | `Ctrl + C`로 멈추고 파일을 직접 받아 설치합니다.<br>① 브라우저에서 [Ubuntu 24.04 WSL 파일](https://releases.ubuntu.com/24.04.5/ubuntu-24.04.5-wsl-amd64.wsl)(약 390MB)을 **다운로드** 폴더에 받습니다.<br>② PowerShell에서 `wsl --install --from-file "$HOME\Downloads\ubuntu-24.04.5-wsl-amd64.wsl" --name Ubuntu-24.04`<br>③ 위 4번부터 이어서 합니다. ②에서 `--from-file`을 모른다고 나오면 `wsl --update` 후 다시 |
| `wsl --install`이 도움말만 출력 | WSL이 오래된 버전. `wsl --update` 후 다시 `wsl --install -d Ubuntu-24.04` |
| `--name`을 모른다는 오류 (`Invalid command line argument: --name`) | WSL이 오래된 버전. `wsl --update` 후 다시 |
| 메모리 8GB 노트북에서 느림 | 아래 "메모리 8GB 노트북에서 느릴 때" 참고 |
| **sudo 비밀번호를 잊음** (`Sorry, try again`이 3번 나오고 멈춤) | 아래 [sudo 비밀번호를 잊었을 때](#sudo-비밀번호를-잊었을-때) |
| `sudo` 비밀번호를 쳐도 화면에 아무것도 안 나옴 | 정상입니다. 안 보여도 입력되고 있으니 끝까지 치고 Enter |
| `Sudo가 이 컴퓨터에서 사용하지 않도록 설정되어 있습니다` (또는 `sudo`·`apt`를 찾을 수 없음) | **PowerShell**에 친 것입니다. `sudo ...`, `bash ...`, `uv ...` 명령은 모두 **WSL2(Ubuntu) 터미널**에서 칩니다(프롬프트가 `PS C:\...>`면 PowerShell, `내이름@...:~$` 또는 `➜ ~`면 Ubuntu) |

### sudo 비밀번호를 잊었을 때

비밀번호는 암호화되어 저장되기 때문에 **원래 비밀번호를 찾아볼 방법은 없습니다.**  
대신 **새 비밀번호로 다시 정하면** 됩니다.

실습 파일·설치한 프로그램은 그대로입니다.

**이런 화면이면 비밀번호가 틀린 것입니다**

```
[sudo] password for hong:
Sorry, try again.
[sudo] password for hong:
Sorry, try again.
sudo: 3 incorrect password attempts
```

#### Windows (WSL) — 1분

1. 열려 있는 WSL2(Ubuntu) 터미널은 그대로 두거나 닫아도 됩니다.
2. 시작 메뉴에서 **PowerShell**을 엽니다(관리자 권한 아니어도 됨).  
   아래를 입력하면 비밀번호 없이 **관리자(root)** 로 Ubuntu에 들어갑니다.

```powershell
wsl -u root
```

   - 기본(`wsl -l -v`에서 `*`)이 수업용이 아니면 이름을 붙입니다: `wsl -d Ubuntu-24.04 -u root`  
     목록의 `docker-desktop`은 Docker가 쓰는 것이라 무시합니다.
   - 프롬프트가 `root@컴퓨터이름:...#` 처럼 `#`으로 끝나면 들어간 것입니다.

3. 내 Ubuntu **사용자 이름**을 확인합니다(이름도 잊었을 때).  
   나오는 폴더 이름이 사용자 이름입니다.

```bash
ls /home
```

4. 새 비밀번호를 정합니다.
   - `hong` 자리에 3번에서 본 이름을 넣습니다.
   - 새 비밀번호를 **두 번** 칩니다(화면에 안 보이는 게 정상).

```bash
passwd hong
```

   `passwd: password updated successfully`가 나오면 성공입니다.

5. `exit`로 나와 WSL2(Ubuntu) 터미널을 다시 열고, 바뀌었는지 확인합니다.  
   새 비밀번호를 치고 아무 오류가 없으면 끝입니다.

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

macOS의 `sudo` 비밀번호는 **맥 로그인 비밀번호**(잠금 화면에서 치는 것)와 같습니다.  
따로 정한 것이 없습니다.

로그인 비밀번호까지 잊었다면 Apple 지원 사이트(support.apple.com)에서 "Mac 로그인 암호 재설정"을 검색해 따라 합니다.

**메모리 8GB 노트북에서 느릴 때**

WSL은 노트북 메모리의 절반(약 4GB)을 씁니다.  
이 크기에서는 가벼운 `gemma3:1b`로 실습을 모두 할 수 있습니다.

WSL 메모리는 늘리지 않습니다.  
늘리면 더 크고 느린 `gemma3:4b`로 바뀌고, Windows가 쓸 메모리가 모자랍니다.

느리면 이렇게 합니다.

1. JupyterLab 메뉴 **Kernel → Shut Down All Kernels...** 로 다 쓴 노트북의 커널을 끕니다.  
   지금 하던 노트북은 처음부터 다시 실행합니다.
2. 안 쓰는 브라우저 탭과 프로그램을 닫습니다.
3. 정확한 답과 그림 읽기는 Gemini 키로 합니다(4-2).

### Windows 기능 켜기 (Windows 10·11, WSL2와 Docker가 안 켜질 때)

보통은 `wsl --install`이 알아서 켭니다.  
**WSL이나 Docker Desktop이 가상화 오류로 안 켜질 때만** 합니다.

Windows 10과 11이 같은 방법입니다.

| Windows 기능 | 필요한가 | Home에 있나 |
|---|---|---|
| **가상 머신 플랫폼** (Virtual Machine Platform) | **꼭 필요** (WSL2와 Docker가 씀) | 있음 |
| **Linux용 Windows 하위 시스템** (Windows Subsystem for Linux) | 함께 켜 둡니다. 새 WSL은 꺼져 있어도 되지만, 옛 WSL은 이것이 있어야 합니다 | 있음 |
| **Hyper-V** | 수업에는 필요 없음. Docker를 WSL2로 쓰기 때문입니다 | **없음** (Pro·Enterprise·Education만). 목록에 없어도 정상입니다 |

**방법 1. 화면에서 켜기**

1. `Win + R` → `optionalfeatures` 입력 → Enter.  
   **Windows 기능 켜기/끄기** 창이 열립니다.
2. **가상 머신 플랫폼**과 **Linux용 Windows 하위 시스템**을 체크하고 **확인**을 누릅니다.  
   가상 머신 플랫폼은 목록을 아래로 내려야 보입니다.
3. 노트북을 **다시 시작**합니다.

![Windows 기능 켜기/끄기 창. Linux용 Windows 하위 시스템과, 아래로 내리면 나오는 가상 머신 플랫폼을 체크하고 확인을 누릅니다](img/setup-29-windows-features.jpg)

▲ **네모 1**: **Linux용 Windows 하위 시스템**을 체크합니다.

**네모 2**: 목록을 아래로 내려 **가상 머신 플랫폼**도 체크합니다(이 그림에는 아직 안 보입니다).

**네모 3**: **확인**을 누릅니다.

위에 보이는 Hyper-V는 그대로 둡니다.  
Home에는 그 줄이 없습니다.

**방법 2. 명령으로 켜기** — PowerShell을 **관리자 권한으로 실행**해 두 줄을 치고 다시 시작합니다.

```powershell
dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart
```

**켰는데도 안 되면** 차례로 봅니다.

1. **작업 관리자**(`Ctrl + Shift + Esc`) → **성능** → **CPU**의 **가상화**를 봅니다.  
   `사용 안 함`이면 [BIOS에서 가상화 켜기](stuck-guide.md#bios에서-가상화-켜기-windows-0x80370102)를 합니다.
2. `사용`인데도 안 되면 게임이나 안드로이드 에뮬레이터가 꺼 둔 것일 수 있습니다.  
   PowerShell(관리자)에서 `bcdedit /set hypervisorlaunchtype auto`를 치고 다시 시작합니다.
3. Avast 같은 백신을 쓰면 백신 설정에서 "하드웨어 지원 가상화"를 끕니다.

Docker Desktop을 설치할 때 **Use WSL 2 instead of Hyper-V**(또는 **WSL 2**)를 고르는 화면이 나올 수 있습니다.  
WSL 2로 둡니다.

**공식 자료**

- Microsoft
  - [WSL 수동 설치(기능 켜는 명령)](https://learn.microsoft.com/ko-kr/windows/wsl/install-manual)
  - [WSL 문제 해결](https://learn.microsoft.com/ko-kr/windows/wsl/troubleshooting)
  - [Windows 10·11에서 가상화 켜기(BIOS)](https://support.microsoft.com/ko-kr/windows/experience/enable-virtualization-on-windows)
  - [Hyper-V 켜기(Pro 이상, 수업에는 필요 없음)](https://learn.microsoft.com/ko-kr/windows-server/virtualization/hyper-v/get-started/install-hyper-v)
- Docker(영어)
  - [Windows 설치와 필요한 사양](https://docs.docker.com/desktop/setup/install/windows-install/)
  - [가상화 문제 해결](https://docs.docker.com/desktop/troubleshoot-and-support/troubleshoot/topics/)

### macOS — 터미널 준비

1. `Command + Space` → **터미널** 실행
2. [터미널 설정 가이드](terminal-guide.md)를 처음부터 따라 합니다(git, zsh 확인, Oh My Zsh, Homebrew, 테마, 플러그인).  
   **2단계(uv)보다 먼저** 해야 경로 설정이 꼬이지 않습니다.

---

## 2단계. Python(uv)과 실습 저장소

### 무엇을 왜 설치하나요?

| 말 | 뜻 | 왜 쓰나요 |
|---|---|---|
| **Python** | 데이터 분석과 AI에 많이 쓰는 프로그래밍 언어 | 실습 코드가 모두 Python입니다 |
| **패키지** | 남이 만들어 둔 코드 묶음. 표 계산, 그래프, 머신러닝 같은 것이 하나씩 들어 있습니다 | 처음부터 다 짜지 않고 가져다 씁니다 |
| **uv** | Python과 패키지를 내려받아 설치하고 실행해 주는 도구 | 모두 같은 버전으로 실습합니다. 버전이 다르면 같은 코드도 오류가 날 수 있습니다 |
| **가상환경**(`.venv`) | 이 실습에서만 쓰는 Python과 패키지를 담은 폴더. 작업마다 따로 두는 공구함과 같습니다 | 컴퓨터에 원래 있던 Python이나 다른 수업의 것과 섞이지 않습니다. 잘못되면 이 폴더만 지우고 다시 만듭니다 |

더 보기: [가상 환경 및 패키지 (Python 문서)](https://docs.python.org/ko/3/tutorial/venv.html) · [uv 문서 (영어)](https://docs.astral.sh/uv/)

### 빠른 길: setup.sh 한 번 (권장)

**git**은 파일이 바뀐 기록을 남기는 도구이고, **저장소**는 그 기록과 파일이 함께 들어 있는 폴더입니다.  
아래의 `git clone`은 인터넷(GitHub)에 있는 실습 저장소를 내 노트북으로 통째로 받아 오는 명령입니다.

더 보기: [버전 관리란? (Git 책)](https://git-scm.com/book/ko/v2/시작하기-버전-관리란%3F)

`setup.sh`를 실행하면 2단계와 4단계(Ollama 모델), 실습 데이터까지 한 번에 준비됩니다.  
끝난 뒤 git 이름·이메일을 등록합니다(아래 '직접 하기' 3번).

Windows는 WSL2(Ubuntu) 터미널, macOS는 터미널에서:

2교시에 저장소를 이미 받았으니 폴더로 들어가 실행만 하면 됩니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
bash setup.sh
```

폴더가 없다고 나오면 먼저 받습니다: `cd ~ && git clone https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student.git`

![setup.sh를 실행한 화면. [1/7]부터 차례로 ✅가 붙으며 진행됩니다](img/setup-01-start.jpg)

▲ **빨간 네모**: 단계 제목(`[1/7] 컴퓨터 확인`) 아래의 줄마다 ✅가 붙으면 그 단계는 통과입니다.  
아래 단계도 같은 모양으로 이어집니다.

끝나면 JupyterLab(실습 파일을 여는 화면)이 브라우저에 뜹니다.  
Windows는 화면에 나온 `http://localhost:8888/...` 주소를 브라우저에 붙여 넣습니다.

이 터미널은 JupyterLab이 차지합니다.  
다음 명령은 **터미널 창(탭)을 하나 더 열어서** 입력하세요.

JupyterLab을 끄려면 이 창에서 `Ctrl + C`를 두 번 누릅니다.

![JupyterLab이 켜질 때 터미널에 나오는 글자. 맨 아래에 http://localhost:8888/lab?token=... 주소가 나옵니다](img/setup-12-jupyter-url.jpg)

▲ **빨간 네모**: Windows에서는 맨 아래에 이런 주소가 나옵니다.  
setup.sh가 끝에 그림의 명령(`uv run jupyter lab --no-browser`)을 실행하기 때문입니다.

`http://localhost:8888/lab?token=`으로 시작하는 줄을 끝까지 복사해 브라우저 주소창에 붙여 넣습니다(그림은 `token=` 뒤의 긴 글자를 줄여 적었습니다).

`setup.sh`가 하는 일입니다.

여러 번 실행해도 됩니다.  
이미 된 단계는 건너뜁니다.

| 단계 | 내용 |
|---|---|
| 1/7 컴퓨터 확인 | macOS / WSL2 구분, WSL1·Git Bash·`/mnt/c` 안에서 실행하면 멈추고 안내, 메모리·저장 공간, curl·git |
| 2/7 Python·pip 확인 | 컴퓨터에 원래 있던 `python3`·`pip` 버전을 **확인만** 하고 건드리지 않음. 켜져 있는 conda·가상환경은 설치 동안만 무시 |
| 3/7 uv | 없으면 설치(관리자 암호 필요 없음), 오래됐으면 업데이트 |
| 4/7 실습 패키지 | Python 3.12와 패키지를 `labs/.venv`에만 설치. Python 버전·pip·핵심 패키지를 실제로 불러와 확인. 깨진 `.venv`는 새로 만듦 |
| 5/7 실습 데이터 | 수업용 전력 데이터 생성, `.env` 파일 만들기 |
| 6/7 Ollama와 로컬 모델 | Ollama가 꺼져 있으면 켜고, **내 사양(GPU·메모리)에 맞는 모델을 추천**해 받기(보통 `gemma3:4b`·`bge-m3`, 약 4.5GB), 실제로 답을 받아 GPU·CPU 중 어디서 도는지와 속도 표시. Docker 확인. 모델과 GPU가 무엇인지는 4단계에서 설명합니다 |
| 7/7 점검 | `uv run check.py --quick` 결과 출력 → JupyterLab 실행 |

- 처음엔 5~10분 걸립니다.  
  다른 창에서 `download.sh`가 아직 모델을 받고 있으면 기다리지 않고 넘어갑니다.
- 7/7 점검에서 Kiro·API 키·Docker가 `[실패]`로 나오는 건 3~5단계를 아직 안 해서입니다.  
  정상입니다.

![setup.sh가 끝난 화면. 3단계(Kiro)가 [실패], API 키가 [주의]나 [실패]인 것은 아직 안 한 단계라서 정상. 마지막 ✅ 줄이 나오면 성공](img/setup-02-end.jpg)

▲ **네모 1**: 요약 줄입니다.  
이때는 `1단계 OK | 2단계 OK`면 되고, 아직 안 한 3~5단계의 `실패`·`주의`는 정상입니다.

**네모 2**: 마지막에 `✅ 실습 Python 환경 준비 끝` 줄이 나오면 성공입니다.

그림의 4단계는 "주의"지만, 키를 넣기 전에는 "실패"로 나옵니다.  
키는 4교시에 넣으니 지금은 정상입니다.

- 멈추면 화면의 `❌` 메시지와 같은 폴더의 **`setup.log`** 파일의 맨 아래 20줄을 보고 [막혔을 때](stuck-guide.md)의 순서대로 풉니다.
- Ollama가 없다고 나오면 `bash download.sh`를 실행합니다(4-1 참고).
- `setup.sh`를 다시 실행할 때 JupyterLab이 이미 켜져 있으면 **새로 띄우지 않고 쓰던 주소를 알려 줍니다**.  
  브라우저에서 쓰던 창을 그대로 쓰면 됩니다.

**setup.sh가 멈출 때**

| 메시지 | 해결 |
|---|---|
| `Git Bash(또는 MSYS)에서 실행했습니다` | **WSL2(Ubuntu) 터미널**(Windows Terminal 탭 옆 `∨` -> **Ubuntu-24.04**, 또는 시작 메뉴의 Ubuntu 24.04)을 열고 거기서 실행 |
| `WSL 1에서 실행 중입니다` | PowerShell(관리자)에서 `wsl --set-version Ubuntu-24.04 2` (이름이 다르면 `wsl -l -v`로 확인해 그 이름으로) |
| `Windows 드라이브(/mnt/c/...) 안에서 실행했습니다` | `cd ~` 후 저장소를 다시 받기 (화면 안내 그대로) |
| `'curl'(또는 git) 명령이 없습니다` | Ubuntu: `sudo apt update && sudo apt install -y curl git` / macOS: `xcode-select --install` |
| `uv 설치에 실패했습니다`, `패키지 설치(uv sync)에 실패했습니다` | 인터넷(학교 Wi-Fi 로그인 등) 확인 후 다시 실행. 받은 것은 이어서 받습니다 |
| `저장 공간이 ...GB 남았습니다` | 공간을 비우고 다시 실행 (권장 20GB) |
| `일부 패키지를 불러오지 못했습니다` | `rm -rf .venv` 후 `bash setup.sh` |
| `uv가 설치되어 있지만 실행되지 않습니다` | 화면의 `rm -f ...` 명령 실행 후 다시 |
| 끝났는데 새 창에서 `uv: command not found` | 터미널(Windows는 WSL2)을 닫았다 다시 열기 |

**Python을 따로 설치하지 않아도 됩니다**

| | 위치 | 바뀌는 것 |
|---|---|---|
| 컴퓨터에 원래 있는 Python (macOS 3.9, Ubuntu 3.10·3.12 등) | `/usr/bin/python3` | 그대로 둡니다 |
| 실습용 Python 3.12 | macOS는 uv가 관리 (`~/.local/share/uv`), Ubuntu 24.04는 원래 있는 3.12를 함께 씀 | 3.12가 없을 때만 새로 받습니다. 관리자 암호 필요 없음 |
| 실습 패키지, 실습용 pip | `labs/.venv/` | 여기에만 설치합니다 |

- 터미널에서 `python3 --version`을 치면 실습 뒤에도 원래 버전이 나옵니다.  
  정상입니다.
- 그래서 실습 명령은 항상 **`uv run ...`** 으로 시작합니다.  
  그냥 `python3 ...`이나 `pip install ...`을 치면 원래 있던 Python으로 실행됩니다.  
  그러면 `SyntaxError`, `No module named ...`, `externally-managed-environment` 같은 오류가 납니다.
- 패키지를 더 설치하고 싶으면 `labs` 폴더에서 `uv pip install 패키지이름`.  
  `setup.sh`를 다시 실행해도 지워지지 않습니다.  
  저장소 파일은 바뀌지 않아 `git pull`도 문제없습니다.
- JupyterLab·Kiro 노트북 안에서는 신경 쓸 필요가 없습니다.  
  노트북은 `labs/.venv`의 Python 3.12로 돕니다.

아래 1~6은 setup.sh가 하는 일을 하나씩 직접 하는 방법입니다.  
setup.sh가 끝났다면 3번(git 등록)만 하고 3단계로 넘어가세요.

### 직접 하기

1. uv 설치 (Windows는 WSL2 터미널, macOS는 터미널):

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

2. **터미널(Windows는 WSL2)을 닫았다가 다시 열고** 확인:

```bash
uv --version
```

3. git에 내 이름·이메일 등록(팀 프로젝트용).
   - 이메일은 **GitHub에 가입할 메일(이미 가입했다면 그 메일)** 로 넣습니다.
   - 4일차에 서비스를 배포할 때 이 메일이 GitHub 계정 메일과 같아야 합니다:

```bash
git config --global user.name "홍길동"
git config --global user.email "GitHub에 가입할 메일 주소"
```

4. 실습 저장소 받기:

```bash
cd ~
git clone https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student.git
cd dongui-2026-winter-ai-camp-student/labs
```

> **Windows**: 반드시 WSL 홈(`~`)에 받으세요.  
> `/mnt/c/...`(Windows 드라이브)에 받으면 매우 느립니다.

5. 실습 패키지 설치(처음 한 번, 수 분 걸림):

```bash
uv sync --inexact
```

6. 점검:

> **Python 파일은 항상 `uv run ...`으로 실행하세요.**  
> `python3 check.py`처럼 실행하면 노트북에 원래 깔린 오래된 Python(예: 3.9)이 쓰여 오류가 납니다.
>
> `check.py`는 이 경우 "Python 버전이 너무 낮습니다"라는 안내를 띄우고 멈춥니다.
>
> Windows(Ubuntu)의 `python3`는 버전은 맞지만 실습 패키지가 없어 `numpy` 같은 줄이 `[실패]`로 나옵니다.
>
> 고장이 아니니 `uv run check.py`로 다시 실행합니다.

```bash
uv run check.py --quick
```

1·2단계가 `OK`면 성공입니다.  
아직 안 한 3~5단계는 `실패`·`주의`로 나오는 게 정상입니다.

---

## 3단계. Kiro IDE·CLI

[Kiro 설치·로그인 가이드](kiro-setup-guide.md)를 따라 합니다.

- **IDE**: Windows·macOS용 설치 파일로 설치 (Windows도 IDE는 Windows에 설치)
- **CLI**: Windows는 **WSL2(Ubuntu) 터미널에서**, macOS는 터미널에서 설치
- 둘 다 **Your organization**을 골라 Start URL([Kiro 가이드](kiro-setup-guide.md)에 적힌 로그인 주소)로 로그인.  
  CLI 화면에는 **Use with Your Organization**으로 나옵니다
- **Windows**: IDE 로그인 뒤 가이드 3단계 끝의 **"Kiro가 Ubuntu(WSL2)를 쓰게 맞추기"** 까지 합니다.  
  실습 폴더를 열고, 터미널 기본값을 Ubuntu로 바꾸는 일입니다.  
  안 하면 Kiro가 명령을 PowerShell에서 실행해 `uv`를 찾지 못합니다
- **Node.js 설치와 MCP 연결**(Kiro 가이드 6단계: `aws-knowledge`, `playwright`)은 3교시에 하지 않습니다.
  - `aws-knowledge`는 **4교시에**, Node.js와 `playwright`는 **5교시에** 합니다.
  - 3교시에는 로그인까지 합니다

확인(`node`와 `mcp list` 두 줄은 4·5교시에 MCP를 연결한 뒤):

```bash
kiro-cli whoami
node --version            # v20 이상
kiro-cli mcp list         # aws-knowledge, playwright가 보이면 OK
```

---

## 4단계. LLM (Ollama · Gemini · Upstage)

### LLM이 뭔가요?

**LLM**(Large Language Model, 큰 언어 모델)은 글을 아주 많이 읽고 **"다음에 나올 말"을 예측하도록 배운 모델**입니다.  
글로 물으면 글로 답합니다.

ChatGPT와 Gemini가 LLM으로 돕니다.  
원리는 2일차 3교시에 배우고, 오늘은 쓸 수 있게 준비만 합니다.

더 보기: [LLM이란 무엇인가요? (AWS)](https://aws.amazon.com/ko/what-is/large-language-model/)

왜 두 가지를 쓰나요?

LLM은 **어디서 계산하느냐**에 따라 둘로 나뉩니다.  
이 과정은 둘 다 씁니다.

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

Ollama는 모델이 아니라, 모델 파일을 내려받아 내 노트북에서 돌려 주는 프로그램입니다.  
동영상 재생 프로그램과 동영상 파일을 떠올리면 됩니다.

재생 프로그램이 Ollama이고, 파일이 `gemma3:4b`입니다.  
그래서 Ollama를 먼저 설치하고, 그다음에 모델 파일을 받습니다.

한 번 받아 두면 인터넷·API 키 없이 씁니다.

#### 설치와 모델 받기

**2교시에 `bash download.sh`를 걸어 두었다면 설치와 모델 받기가 함께 됩니다.**  
그 창을 봅니다.

- 두 모델 줄이 모두 ✅면 아래 "모델 이름 읽는 법"으로 갑니다.
- 중간에 멈췄으면 한 번 더 실행합니다.  
  받던 데서 이어집니다.

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
bash download.sh
```

스크립트로 설치가 안 될 때만 아래처럼 직접 설치합니다.

| Windows (WSL2 터미널) | macOS |
|---|---|
| `sudo apt install -y zstd && curl -fsSL https://ollama.com/install.sh \| sh && rm -f ~/.ollama-installing` | https://ollama.com/download 에서 **Download manually**를 눌러 앱(.dmg)을 받아 설치하고 실행 |

![Ollama 다운로드 화면(macOS). 앱은 회색 명령 상자 아래 Download manually에서 받습니다](img/setup-03-ollama-download.jpg)

▲ **빨간 네모**: macOS는 회색 명령 상자 아래의 **Download manually**를 눌러 앱(.dmg)을 받습니다.

직접 설치했으면 `bash download.sh`를 다시 실행해 모델을 받습니다.  
내 사양에 맞는 모델(보통 `gemma3:4b`)과 `bge-m3`를 합쳐 약 4.5GB입니다.

받는 동안 아래 "모델 이름 읽는 법"을 읽습니다.

#### 모델 이름 읽는 법 (`gemma3:4b`의 `4b`가 뭔가요?)

모델 이름은 `이름:크기`로 읽습니다.  
`gemma3`는 구글이 공개한 모델의 이름입니다.

`4b`는 크기이고, 버전이 아닙니다.

모델은 숫자가 아주 많이 담긴 파일입니다.  
이 숫자 하나하나를 **파라미터**라고 부릅니다.

`4b`는 그 숫자가 **약 40억 개**라는 뜻입니다(b는 billion, 10억. 정확히는 약 39억 개).

| 이름 | 모델 속 숫자(파라미터) | 내려받는 파일 | 필요한 메모리(CPU로 돌릴 때) | 특징 |
|---|---|---|---|---|
| `gemma3:1b` | 약 10억 개 | 약 0.8GB | 약 2GB | 가장 가볍습니다. 이미지는 못 읽습니다 |
| `gemma3:4b` | 약 40억 개 | 약 3.3GB | 약 4GB | 수업 기준 모델입니다. 한국어·이미지 |
| `gemma3:12b` | 약 120억 개 | 약 8.1GB | 약 14GB | 더 똑똑하지만 무겁고 느립니다. 그래픽카드 메모리 12GB쯤부터 |
| `gemma3:27b` | 약 270억 개 | 약 17GB | 약 32GB | 가장 똑똑합니다. 그래픽카드 메모리 24GB 이상일 때 |

- **숫자가 많을수록** 잘 답하지만, 파일이 크고 메모리를 많이 쓰고 느립니다.
- **메모리가 넉넉해야 하는 까닭**: 모델은 쓸 때 파일을 통째로 메모리에 올립니다.  
  그래서 메모리가 작은 노트북은 `gemma3:1b`를 추천받습니다.
- **`4b`와 4GB는 다른 단위입니다.**
  - `4b`는 숫자의 개수이고, GB는 파일·메모리의 크기입니다.
  - Ollama로 받는 `gemma3:4b` 파일은 숫자 하나를 1바이트 안팎으로 줄여 담습니다.
  - 그래서 약 39억 개가 약 3.3GB 파일이 됩니다(1GB는 약 10억 바이트).
- 다른 모델의 3B·7B도 같은 식으로 읽습니다(약 30억 개, 약 70억 개).  
  대문자 B도 같은 뜻이고, M은 million(100만)입니다.
- 표의 GB 값은 대략입니다.  
  이 숫자들이 무슨 일을 하는지는 6교시(AI·머신러닝 기초)에 봅니다.

#### 내 컴퓨터에 맞는 모델 고르기 (자동)

내 노트북 사양을 몰라도 됩니다.

**실습 폴더에서 아래 한 줄**이면 사양을 읽어 모델을 추천해 줍니다.  
`setup.sh`도 같은 것을 자동으로 실행해 추천 모델을 받습니다.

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

- **메모리 "WSL이 쓰는 몫 7.7GB"**: Windows는 메모리의 절반쯤만 WSL(Ubuntu)에 내줍니다.
  - 그래서 16GB 노트북이 7.7GB로 나오는 것이 정상입니다.
  - 모델은 이 몫 안에서 돕니다.
- **실행 장치 CPU·GPU**: CPU는 컴퓨터의 기본 계산 장치입니다.
  - GPU(그래픽카드)는 같은 계산을 한꺼번에 많이 하는 장치입니다.
  - LLM은 토큰 하나를 낼 때마다 모델 속 숫자 수십억 개로 계산합니다.
  - 그래서 GPU가 있으면 훨씬 빠르고, 없으면 CPU가 대신 계산합니다.
  - 수업 모델은 CPU로도 충분합니다.
- **속도 "초당 9.5토큰"**: 토큰은 LLM이 글을 읽고 쓰는 단위(낱말이나 글자 몇 개)입니다.
  - 한글은 대략 두 글자에 1토큰꼴이라, 초당 9.5토큰이면 1초에 스무 글자 가까이 써 냅니다.
  - 토큰은 2일차 3교시에 자세히 배웁니다.

**GPU는 Ollama가 알아서 씁니다.**  
따로 설정할 것이 없습니다.

| 내 컴퓨터 | 계산하는 곳 | 추천 |
|---|---|---|
| NVIDIA 그래픽카드 (RTX·GTX, 전용 메모리 6GB 이상) | GPU (가장 빠름) | `gemma3:4b` (더 큰 모델은 아래 표) |
| NVIDIA 그래픽카드 (전용 메모리 4GB 정도) | GPU 일부 + CPU | `gemma3:4b` (WSL 몫 메모리가 4GB보다 작으면 `gemma3:1b`) |
| 맥 Apple 칩 (M1 이후) | 내장 GPU | 메모리 8GB 이상 `gemma3:4b`, 8GB 미만 `gemma3:1b` (더 큰 모델은 아래 표) |
| 내장 그래픽만 있는 Windows 노트북 (Intel Iris·UHD, AMD Radeon 내장) | CPU (WSL에서는 내장 그래픽을 못 씀) | WSL 몫 메모리 4GB 이상 `gemma3:4b`, 그보다 작으면 `gemma3:1b` |

**내 컴퓨터가 좋으면 더 큰 모델도 써 봅니다 (선택).**  
수업은 모두 `gemma3:4b`로 합니다.

자료의 답과 숫자도 `gemma3:4b`로 잰 것입니다.  
그래서 먼저 4b로 실습하고, 시간이 남을 때 큰 모델로 바꿔 같은 질문의 답을 견줍니다.

큰 모델은 USB에 없습니다.  
용량이 크니 강의실 인터넷이 느리면 집에서 받습니다.

| 그래픽카드 전용 메모리 | 예 | 바꿔 볼 큰 모델 | 4일차 챗봇용 (도구를 스스로 부름) |
|---|---|---|---|
| 없음, 또는 6GB 미만 | 내장 그래픽, GTX 1650 | 없음 (`gemma3:4b` 또는 `1b`) | `qwen3:4b` (2.5GB), WSL 몫 메모리가 4GB보다 작으면 `qwen3:1.7b` (1.4GB) |
| 8GB | RTX 4060 | 없음 (`gemma3:4b`) | `qwen3:8b` (5.2GB) |
| 12GB | RTX 3080 Ti, 4070 | `gemma3:12b` (8.1GB) | `qwen3:8b` (5.2GB) |
| 16GB | 노트북용 RTX 3080 Ti, 5080 | `gemma3:12b` (8.1GB) | `qwen3:14b` (9.3GB) |
| 24GB 이상 | 노트북용 RTX 5090(24GB), RTX 4090, 5090(32GB) | `gemma3:27b` (17GB) | `qwen3:30b` (19GB) |
| 맥 Apple 칩 | 메모리 16GB / 36GB 이상 | `gemma3:12b` / `gemma3:27b`(32GB 맥에서는 멈췄습니다) | `qwen3:8b` / `qwen3:30b` (24GB부터는 `qwen3:14b`) |

속도가 얼마나 다른지는 이 정도입니다.  
강사 PC(RTX 3080 Ti 12GB)에서 2026-12-22에 잰 값이고, 모델이 그래픽카드 메모리에 다 들어갔을 때입니다.

1초에 토큰이 많을수록 빠릅니다.

| 모델 | 쓴 그래픽 메모리 | 1초에 쓰는 토큰 |
|---|---|---|
| `gemma3:4b` | 2.9GB | 약 156개 |
| `gemma3:12b` | 8.0GB | 약 77개 |
| `qwen3:4b` / `8b` / `14b` | 3.2GB / 5.6GB / 9.6GB | 약 128개 / 118개 / 70개 |

이름이 같은 그래픽카드라도 노트북용과 데스크톱용은 메모리가 다릅니다.  
표를 외울 필요는 없습니다.

위의 `common.hardware` 명령이 내 메모리를 읽어 알맞은 이름과 받는 명령을 알려 줍니다.  
바꾸는 명령은 `uv run python -m common.hardware --use gemma3:12b`입니다.

- `--test` 결과가 느리다고 나오면(초당 4토큰 미만) 한 단계 작은 모델을 권합니다.
- 모델을 바꾸려면: `uv run python -m common.hardware --use gemma3:1b` (`.env`에 적고 내려받음).
  - 열어 둔 실습 노트북은 커널(노트북의 코드를 실제로 실행해 주는 프로그램)을 다시 시작해야 반영됩니다.
  - 기본(자동 추천)으로 돌아가려면 `.env`의 `OLLAMA_MODEL=` 뒤를 비우고 `bash setup.sh`.
- `gemma3:1b`는 이미지를 못 읽습니다.  
  이미지 실습은 Gemini 키로 합니다.
- NVIDIA 그래픽카드가 있는데 "로컬 LLM에는 안 씀"으로 나오면 차례로 합니다.
  1. Windows에서 **NVIDIA 드라이버를 최신으로** 업데이트합니다.
  2. PowerShell에서 `wsl --shutdown`을 칩니다.
  3. Ubuntu를 다시 엽니다.
  4. labs 폴더에서 `bash setup.sh`를 칩니다.

  WSL 안에는 드라이버를 따로 설치하지 않습니다.

직접 받으려면 `ollama pull gemma3:4b`(약 3.3GB) 또는 `ollama pull gemma3:1b`(약 0.8GB)입니다.

#### 임베딩 모델 받기 (3일차 RAG용, 약 1.2GB)

`bge-m3`는 질문에 답하는 모델이 아닙니다.  
글을 숫자 묶음으로 바꾸기만 합니다.

이 일을 임베딩(embedding)이라고 하고, 이런 모델을 임베딩 모델이라고 부릅니다.

뜻이 비슷한 글은 숫자도 가깝게 나옵니다.  
그래서 많은 문서 가운데 질문과 뜻이 비슷한 부분을 찾을 수 있습니다.

3일차에 공장 문서(요금 규정, 설비 매뉴얼)를 찾아서 답하는 실습(RAG)에 쓰고, 오늘은 받아 두기만 합니다.

```bash
ollama pull bge-m3
```

#### 확인

`gemma3:4b` 자리에는 **위에서 추천받은 모델 이름**을 씁니다.  
`gemma3:1b`를 추천받았다면 `ollama run gemma3:1b ...`입니다.

추천과 다른 모델 이름을 그대로 치면 그 모델(4b는 3.3GB)을 새로 받습니다.

모델 이름을 몰라도 되는 확인은 `uv run python -m common.hardware --test`입니다.

```bash
ollama run gemma3:4b "공장 전력 데이터를 분석할 때 먼저 볼 것을 한 문장으로 알려 줘"
```

![ollama run 결과. 한국어 답이 한 문장 나오면 성공](img/setup-04-ollama-run.jpg)

▲ **빨간 네모**: 명령 아래에 한국어 답이 한 문장 나오면 성공입니다.

답이 나오면 성공입니다.  
대화 모드에 들어갔다면 `/bye`로 나옵니다.

> 컴퓨터를 켜고 **처음 묻는 답은 30초~1분 넘게** 걸릴 수 있습니다(모델 파일을 메모리·GPU에 올리는 시간).  
> 두 번째부터는 빠릅니다.

| 증상 | 해결 |
|---|---|
| `could not connect to ollama` (Windows) | WSL2(Ubuntu) 터미널에서 `sudo systemctl start ollama`를 친 뒤 다시 시도. `System has not been booted with systemd`가 나오면 창을 하나 더 열어 `ollama serve`를 켜 둔다 |
| `could not connect to ollama` (macOS) | Ollama 앱을 실행(메뉴 막대에 라마 아이콘) |
| `ollama serve`를 쳤는데 `address already in use` | Ollama가 이미 켜져 있는 것.<br>그대로 쓰면 됩니다 |
| 답이 너무 느림 | `uv run python -m common.hardware --test`로 속도 확인 → `uv run python -m common.hardware --use gemma3:1b`. 브라우저 탭과 다른 프로그램도 닫기 |

#### 로컬 모델을 돌리면 컴퓨터 수명이 줄어드나요?

수업처럼 가끔 묻고 답을 받는 정도는 걱정하지 않아도 됩니다.  
답을 쓰는 동안만 CPU나 그래픽카드를 많이 쓰고, 끝나면 쉽니다.

다만 **며칠씩 쉬지 않고 돌리면 열 때문에 부품이 더 빨리 낡을 수 있습니다.**  
무거운 게임을 오래 하는 것과 비슷합니다.

| 부품 | 어떻게 되나 |
|---|---|
| 배터리 | 가장 신경 쓸 곳입니다. 열은 배터리 수명을 줄입니다. Apple은 주변 온도가 35도를 넘는 곳에서 쓰면 배터리 용량이 영구히 줄 수 있다고 안내합니다 |
| CPU, 그래픽카드 | 너무 뜨거워지면 스스로 속도를 낮추고, 그래도 안 되면 꺼져서 고장을 막습니다. Intel은 일하는 동안 최고 온도에 닿는 것만으로 문제는 아니라고 설명합니다. 오래 뜨겁게 쓰면 수명에 좋을 것은 없지만, 얼마나 줄어드는지 잘라 말할 자료는 찾지 못했습니다 |
| 팬 | 돌아가는 부품이라 많이 돌수록 닳습니다. 답을 쓰는 동안 팬 소리가 커지는 것은 정상입니다 |

이렇게 쓰면 됩니다.

- 단단하고 평평한 책상에 놓고 바람구멍을 막지 않습니다.  
  이불이나 무릎 위에서는 돌리지 않습니다.
- 충전기를 꽂고 씁니다.
- 다 썼으면 모델을 내립니다.
  - `ollama ps`로 올라와 있는 모델을 보고 `ollama stop gemma3:4b`로 내립니다.
  - 그냥 두어도 5분 동안 안 쓰면 내려갑니다.
- 수백 건을 한꺼번에 돌리거나 밤새 돌릴 일은 클라우드(Gemini)로 하거나 나눠서 합니다.
- 너무 뜨겁거나 갑자기 꺼지면 멈추고 식힙니다.  
  `gemma3:1b`로 바꾸거나 Gemini를 씁니다.

더 보기: [Apple 배터리 안내](https://www.apple.com/batteries/maximizing-performance/), [Intel 프로세서 온도 안내](https://www.intel.com/content/www/us/en/support/articles/000005597/processors.html), [Ollama 자주 묻는 질문](https://docs.ollama.com/faq) (모두 영어)

작은 로컬 모델은 빠르고 무료지만 사실을 틀리게 말할 때가 있습니다.  
정확한 답이 필요한 리포트·설명은 아래 클라우드 API(Gemini, Upstage)를 씁니다.

### 4-2. 클라우드 LLM API 키 (Gemini, Upstage)

클라우드 LLM은 회사의 큰 컴퓨터에서 돕니다.  
그래서 실습 코드가 인터넷으로 질문을 보내고 답을 받아 옵니다.

이렇게 프로그램이 다른 회사의 서비스를 불러 쓰는 창구를 **API**라고 합니다.  
휴대폰 날씨 앱이 기상청 자료를 받아 오는 것도 API입니다([더 보기, AWS](https://aws.amazon.com/ko/what-is/api/)).

**API 키**는 그 창구에서 누가 쓰는지 알려 주는 출입증(긴 글자열)입니다.  
실습 코드는 질문을 보낼 때마다 이 키를 함께 보냅니다.

키는 코드가 아니라 `.env`라는 설정 파일에 적어 둡니다.  
코드에 직접 쓰면 코드를 공유할 때 키도 같이 새기 때문입니다.

**Gemini를 기본으로 씁니다.**  
카드 없이 무료로 쓸 수 있고 그림도 읽기 때문입니다.

Upstage 키는 시간이 남을 때만 만듭니다.  
4교시에는 ①을 마치면 ②를 건너뛰고 ③으로 갑니다.

| | Google Gemini (기본) | Upstage Solar (견줘 보기) |
|---|---|---|
| 어느 회사 | 구글 | 한국 회사 업스테이지 |
| 수업에서 쓰는 모델 | `gemini-3.5-flash-lite` | `solar-mini-4-5` |
| 잘하는 것 | 한국어 글, **그림 읽기** | 한국어 글 (이 과정에서는 그림을 보내지 않습니다) |
| 돈 | 무료 등급이 있습니다. 카드를 넣지 않습니다 | 쓴 만큼 냅니다. 2026년 11월 12일부터 새로 가입한 사람에게 주던 무료 크레딧(미리 채워 둔 돈)이 없어졌습니다 |
| 돈을 안 내면 | 정해진 한도까지 씁니다 | 키는 만들 수 있지만 부르면 `403` 오류가 납니다. 대신 웹 화면(Playground)은 무료입니다 |
| 보낸 글은 | 구글이 서비스를 고치는 데 쓰고, 사람이 읽을 수도 있습니다 | API로 보낸 글은 모으지 않는다고 합니다. Playground에 넣은 글은 모델을 고치는 데 쓰일 수 있습니다 |

2026-12-22에 두 회사의 공식 문서에서 본 내용입니다.  
바뀔 수 있습니다.

> **이 과정에서는 어느 쪽에도 카드를 등록하지 않습니다.**  
> Upstage 키가 `403`이어도 수업은 모두 할 수 있습니다.

#### ① Gemini: 가입부터 키 만들기까지

**개인 구글 계정**을 씁니다.  
학교 계정은 학교가 막아 둔 경우가 있습니다.

만 18세 이상만 쓸 수 있습니다(구글 약관).

1. https://aistudio.google.com/apikey 를 열고 구글 계정으로 로그인합니다.  
   처음이면 약관에 동의합니다.
2. **API 키 만들기**를 누릅니다.
   - 처음 쓰는 계정이면 키가 이미 하나 만들어져 있기도 합니다.
   - 그러면 그 키를 써도 됩니다.

   ![Google AI Studio의 API 키 화면. 오른쪽 위 "API 키 만들기"를 누릅니다(키 값은 가렸습니다)](img/crop-gemini-apikey.jpg)

   ▲ **빨간 네모**: 오른쪽 위의 **API 키 만들기**를 누릅니다.

3. 이름은 그대로 두고 **키 만들기**를 누릅니다.

   !["새 키 만들기" 창. 이름은 그대로 두고 "키 만들기" → 만들어진 키를 복사](img/setup-06-gemini-create.jpg)

   ▲ **빨간 네모**: 이름은 그대로 두고 **키 만들기**를 누릅니다.

   ![만들어진 키를 복사하는 창](img/setup-20-gemini-copy.jpg)

   ▲ **빨간 네모**: 창이 바뀌면 **키 복사**를 누릅니다.  
   회색으로 덮은 자리에 내 키가 보입니다.

4. 만들어진 키를 **복사 단추**로 복사합니다.  
   손으로 옮겨 적으면 틀리기 쉽습니다.
5. 표의 **결제 등급** 칸에 **무료 등급**이라고 나오는지 봅니다.
   - 그 위의 **결제 설정**은 누르지 않습니다.
   - 돈을 내는 등급으로 바꾸는 단추입니다.

#### ② Upstage: 가입부터 키 만들기까지

**시간이 남을 때만 합니다.**  
없어도 수업을 모두 할 수 있습니다.

4교시에는 ③으로 넘어갑니다.

1. https://console.upstage.ai/api-keys 를 열고 **Continue**를 눌러 가입하거나 로그인합니다.  
   이메일로 가입하면 인증 번호가 메일로 옵니다(24시간 안에 넣습니다).

   ![Upstage 콘솔의 로그인 화면. 가운데 Continue를 누릅니다](img/crop-upstage-login.jpg)

   ▲ **빨간 네모**: 가운데의 **Continue**를 누릅니다.  
   가입도 여기서 시작합니다.

   ![Upstage에 처음 들어가면 뜨는 안내 창](img/setup-21-upstage-welcome.jpg)

   ▲ **빨간 네모**: 처음 들어가면 "How would you like to start?" 창이 뜹니다.  
   **Skip**을 눌러 닫습니다.

   아래에 쿠키 안내가 보이면 **Decline**을 누릅니다.

2. API keys 화면에서 키를 만들고, **목록에서** 복사합니다.  
   만든 직후의 창에는 키가 나오지 않습니다.

   ![Upstage API keys 화면](img/crop-upstage-create.jpg)

   ▲ **빨간 네모**: 오른쪽 위의 **Create new key**를 누릅니다.

   ![키 이름을 넣는 창](img/setup-23-upstage-name.jpg)

   ▲ **네모 1**: 알아보기 쉬운 이름을 적습니다.  
   처음 적혀 있는 이름을 그대로 둬도 됩니다.

   **네모 2**: **Create**를 누릅니다.

   ![키가 만들어졌다는 창](img/setup-24-upstage-done.jpg)

   ▲ **빨간 네모**: **Done**을 눌러 닫습니다.

   ![키 목록에서 복사하는 곳](img/setup-25-upstage-copy.jpg)

   ▲ **빨간 네모**: 목록에서 내 키 오른쪽의 **복사 아이콘**을 누릅니다.  
   회색으로 덮은 자리에 내 키가 보입니다.

   나중에 다시 와서 복사해도 됩니다.
3. 카드(결제 수단)를 넣으라는 화면은 건너뜁니다.
   - 설문에 답하면 크레딧을 준다는 안내가 보이면 답해도 됩니다.
   - 크레딧이 들어왔는지는 [Billing → Credit](https://console.upstage.ai/billing/credit)에서 봅니다.

   ![Upstage 콘솔의 왼쪽 메뉴](img/crop-upstage-credit-menu.jpg)

   ▲ **네모 1**: 왼쪽 메뉴의 **Credit**을 누릅니다.

   ![Upstage 크레딧 화면](img/crop-upstage-credit.jpg)

   ▲ **네모 2**: 남은 크레딧입니다.  
   **$0.00**이면 키를 불렀을 때 `403`이 나옵니다.

   **Purchase credits**와 **Start auto-recharge**는 돈을 내는 단추이니 누르지 않습니다.

**키가 `403`이면 웹 화면으로 견줘 봅니다.**  
[Playground](https://console.upstage.ai/playground/chat)는 로그인하지 않아도 무료입니다.

개인 정보나 회사 자료는 넣지 않습니다.

![Upstage Playground 화면. 오른쪽에서 모델을 고르고 아래 칸에 질문을 씁니다](img/crop-upstage-playground.jpg)

▲ **네모 1**: 쓸 모델입니다.  
**Solar Mini 4.5** 그대로 둡니다.

**네모 2**: 여기에 질문을 씁니다.

아래의 쿠키 안내가 가리면 **Decline**을 눌러 닫습니다.

보내면 **새 탭**(Solar Chat)이 열립니다.  
로그인하라고 하면 방금 만든 계정으로 들어갑니다.

![새 탭에 질문이 옮겨진 화면](img/setup-27-upstage-solar-send.jpg)

▲ **빨간 네모**: 새 탭에 내 질문이 옮겨져 있습니다.  
**보내기 단추를 한 번 더** 눌러야 답이 나옵니다.

![Solar Chat의 답](img/setup-28-upstage-solar-answer.jpg)

▲ **빨간 네모**: 여기에 답이 나옵니다.  
같은 질문을 해도 답은 조금씩 다릅니다.

#### ③ `.env`에 키 넣기

1. 실습 폴더에 설정 파일이 있는지 봅니다.  
   `setup.sh`를 했다면 이미 있습니다.

   ```bash
   cd ~/dongui-2026-winter-ai-camp-student/labs
   [ -f .env ] || cp .env.example .env     # 이미 있으면 그대로 둡니다
   ```

2. 파일을 엽니다.
   - 이름이 점(`.`)으로 시작하는 파일은 JupyterLab의 파일 목록에 보이지 않습니다.
   - **Codespaces**는 왼쪽 파일 목록에서 `labs/.env`를 누르면 됩니다.
   - **WSL2와 macOS**는 터미널에서 vim으로 엽니다.  
     아래처럼 치면 Gemini 키를 넣을 줄에서 열립니다.

   ```bash
   vim "+/^GEMINI_API_KEY=" .env
   ```

3. **`A`**(대문자, `Shift + A`)를 누르고 `=` 바로 뒤에 키를 붙여 넣습니다.  
   한글 입력 상태면 먼저 영어로 바꿉니다.  
   Upstage 키는 있을 때만, 화살표 키로 그 줄에 가서 넣습니다.  
   따옴표와 빈칸은 넣지 않습니다.

   ```
   UPSTAGE_API_KEY=여기에 Upstage 키
   GEMINI_API_KEY=여기에 Gemini 키
   ```

4. **`Esc`** 를 누르고 **`:wq`** 를 친 뒤 **Enter**를 누르면 저장하고 나옵니다.
   - 잘못 고쳤으면 `Esc` → `:q!` → Enter를 칩니다. 저장하지 않고 나옵니다.
   - `vim: command not found`가 나오면 `sudo apt install -y vim`을 먼저 칩니다.
   - Codespaces에서는 `Ctrl/Cmd + S`로 저장합니다.

`LLM_PROVIDER=gemini`는 그대로 둡니다.  
"따로 고르지 않으면 Gemini가 답한다"는 뜻입니다.

#### ④ 키가 되는지 확인하기 (노트북 1-4)

JupyterLab에서 **`day1/1_04_api_keys.ipynb`** 를 열고 셀을 위에서부터 실행합니다.  
JupyterLab을 켜는 법은 아래 '실습 노트북 여는 법'에 있습니다.

4교시에는 2절까지만 합니다.

넣은 키를 한 번씩 불러 보고, 안 되면 까닭과 할 일을 표로 알려 줍니다.  
Upstage가 "건너뜀"이면 정상입니다.

같은 질문을 세 모델에 보내 견주는 3절은 시간이 남을 때 합니다.

![JupyterLab에서 day1 폴더의 1_04_api_keys.ipynb를 연 화면](img/crop-jupyter-keys.jpg)

▲ **네모 1**: 왼쪽 목록에서 `day1` 폴더로 들어갑니다.

**네모 2**: **1_04_api_keys.ipynb**를 두 번 눌러 엽니다.

터미널에서 키만 빨리 보려면 이렇게 합니다.

```bash
uv run python -m common.keycheck
```

| 보이는 것 | 할 일 |
|---|---|
| `gemini`가 ✅ | 수업 준비가 끝났습니다 |
| 키가 틀렸습니다 (`400`, `401`) | 키를 다시 복사해 붙여 넣고 저장합니다. 방금 만든 키면 1분 뒤에 다시 해 봅니다 |
| 키 자리에 키가 아닌 글자가 있습니다 (노트북 셀에서는 `UnicodeEncodeError`) | `.env`의 그 줄에서 `=` 뒤를 모두 지우고 키만 다시 붙여 넣어 저장합니다.<br>이미 열어 둔 다른 노트북은 커널을 다시 시작합니다 |
| 연결이 안 됩니다 (노트북 셀에서는 `Connection error`) | 키 문제가 아닙니다.<br>인터넷(학교 Wi-Fi 로그인)을 확인하고 다시 해 봅니다 |
| 휴대폰 확인을 요구합니다 (`403`) | https://aistudio.google.com/projects 에서 **Verify project**를 누르고 휴대폰 카메라로 QR 코드를 찍습니다 |
| `upstage`가 크레딧이 없습니다 (`403`) | 그대로 둡니다. Playground로 견줘 봅니다 |
| Gemini 키를 끝내 못 만들었습니다 | 노트북 첫 코드 셀에서 Ollama 줄의 `# `을 지워 로컬 모델로 합니다.<br>Kiro에 로그인해 두었으면 Kiro 줄이 더 빠르고 정확합니다([Kiro를 LLM처럼 쓰기](cli-llm-guide.md)).<br>예제는 `.env`의 `LLM_PROVIDER`를 `kiro`나 `ollama`로 바꿉니다 |

#### ⑤ 얼마나 쓸 수 있나요

**5일 실습을 한 번 다 돌리면** LLM에 **약 95번** 묻습니다.  
보내는 글이 약 37,000토큰, 받는 글이 약 7,600토큰입니다.

노트북 전부, 4일차 챗봇 질문 10개, 예제 04·06을 합친 양입니다.  
자료를 만들며 로컬 모델로 잰 값입니다.

토큰은 LLM이 글을 읽고 쓰는 단위(낱말이나 글자 몇 개)이고, 한글은 대략 두 글자에 1토큰입니다.  
Gemini로 하면 그림을 더 잘게 세어 5만 토큰 안팎이 됩니다.

**Gemini 무료 등급** (2026-12-22에 본 값, 바뀔 수 있음)

| 한도 | 얼마 | 5일 실습에 견주면 |
|---|---|---|
| 1분에 보내는 횟수 (RPM) | 15번 (이 과정의 키로 확인한 값) | 가장 먼저 걸립니다. 95번을 쉬지 않고 보내면 7분쯤 걸리는 셈입니다 |
| 하루에 보내는 횟수 (RPD) | **500번** | 5일 실습 전체를 **하루에 약 5번** |
| 돈 | 0원 | |

팀 프로젝트 때도 날마다 이만큼 씁니다.  
500번이면 예제 06(AI 어시스턴트)에 하루 약 160번 묻거나, 예제 04(탄소 리포트)를 하루 약 500번 만드는 양입니다.

수업과 프로젝트에는 넉넉합니다.

한도와 내가 쓴 양은 [AI Studio의 비율 제한 화면](https://aistudio.google.com/rate-limit)에서 봅니다(왼쪽 메뉴 **비율 제한**).  
`Gemini 3.5 Flash Lite` 줄의 **RPD**가 `쓴 횟수 / 500`으로 나옵니다.

1분 한도는 **RPM** 칸입니다.

![AI Studio의 왼쪽 메뉴](img/crop-gemini-limit-menu.jpg)

▲ **네모 1**: 왼쪽 메뉴의 **비율 제한**을 누릅니다.

![비율 제한 화면의 모델 표. 가운데 카테고리 칸은 빼고 붙였습니다](img/crop-gemini-limit.jpg)

▲ **네모 2**: `Gemini 3.5 Flash Lite` 줄에서 앞 숫자가 내가 쓴 가장 많은 양, 뒤 숫자가 한도입니다.

- 예제 06은 질문 하나에 LLM을 3번쯤 부릅니다(2번에서 많으면 11번).
- 예제 07(에이전트 팀)은 6~15번쯤 부릅니다.
- 예제 04는 리포트 한 장에 1번입니다.
- 하루 한도는 **한국 시각 오후 5시**에 다시 찹니다(여름에는 오후 4시).  
  낮에 많이 썼어도 저녁에는 새 한도입니다.
- 한도는 키마다가 아니라 **프로젝트**(구글이 키를 묶어 두는 단위)마다입니다.  
  키를 더 만들어도 늘지 않습니다.
- **팀 프로젝트 기간(1/6 ~ 1/14)** 에도 같은 한도가 날마다 새로 찹니다.
  - 각자 자기 키를 쓰면 한도도 각자입니다.
  - 배포한 서비스도 여는 사람이 화면에 자기 키를 넣어 씁니다.

**Upstage** (2026-12-22에 본 값, 바뀔 수 있음. 부가세 10% 별도)

| 모델 | 100만 토큰당 가격 (보낼 때 / 받을 때) | 5일 실습 한 번 | 1분 한도 |
|---|---|---|---|
| `solar-mini-4-5` (수업용) | 1월 7일 오전 9시까지 $0.03 / $0.12, 그 뒤 $0.08 / $0.32 | 약 3원, 그 뒤 약 7원 | 100번, 25만 토큰 |
| `solar-pro-4` (더 큰 모델) | $0.15 / $0.60 | 약 12원 | 100번, 25만 토큰 |

크레딧이 있다면 아주 넉넉합니다.  
1달러(약 1,300원)로 5일 실습을 `solar-mini-4-5`로 200번 넘게 돌릴 수 있습니다.

1분 한도도 Gemini보다 큽니다.  
그래도 기본이 Gemini인 까닭은 **새로 가입한 사람이 돈을 내지 않고 쓸 수 있는 쪽이 Gemini**이기 때문입니다.

**쓸 수 있는 다른 모델**: Gemini 무료 등급에서는 다른 모델도 쓸 수 있습니다.  
`gemini-3.1-flash-lite`, `gemini-3.6-flash`, `gemini-3.8-flash`입니다.

- 한도는 모델마다 따로이니 비율 제한 화면에서 먼저 봅니다.
- 바꾸려면 `.env`의 `LLM_MODEL=` 뒤에 이름을 적습니다.
- 수업은 기본값(빈칸)으로 합니다.
- `LLM_PROVIDER`를 바꾸면 이 칸을 비웁니다.  
  모델 이름은 회사마다 달라서 그대로 두면 `404`가 납니다.

#### ⑥ 한도에 걸리면 (429)

`429`는 "너무 많이 보냈으니 잠시 뒤에 오라"는 오류 번호입니다.  
키가 고장 난 것이 아닙니다.

| 걸린 한도 | 어떻게 되나 | 할 일 |
|---|---|---|
| 1분 한도 | 실습 코드가 `[안내] … 기다렸다가 이어서 합니다`를 찍고 알아서 기다립니다 | 그대로 둡니다. 길면 2분쯤 멈춥니다 |
| 하루 한도 | 기다려도 풀리지 않아 `하루에 보낼 수 있는 횟수를 다 썼습니다`라는 안내와 함께 멈춥니다 | 노트북 첫 코드 셀에서 `gemini-3.1-flash-lite` 줄의 `# `을 지웁니다. 한도는 모델마다 따로 셉니다. Kiro나 Ollama 줄도 됩니다([가이드](cli-llm-guide.md)). 예제는 `.env`의 `LLM_PROVIDER`를 바꿉니다. 오후 5시가 지나면 되돌립니다 |

> **API 키는 비밀번호와 같습니다.**  
> 다른 사람에게 보내거나 GitHub에 올리지 마세요(`.env`는 git에 올라가지 않게 설정돼 있습니다).
>
> 무료 등급은 보낸 내용이 서비스 개선에 쓰이니, 이름·연락처·원본 데이터는 보내지 않습니다.  
> 실습 데이터는 **집계한 숫자만** 보냅니다.

---

## 5단계. AWS CLI, Docker, 실습 데이터

수업에서는 4교시에 아래 [Docker 설치](#docker-설치)부터 하고, AWS CLI는 5교시에 합니다.

### AWS CLI 설치

AWS CLI는 AWS(아마존의 클라우드 서비스)에 터미널에서 명령을 보내는 도구입니다.  
4일차에 내 노트북의 가짜 AWS에 명령을 보낼 때 씁니다.

가짜 AWS(Floci)는 AWS와 같은 API를 내 노트북에서 받아 처리하는 오픈소스 에뮬레이터입니다.  
AWS 계정과 로그인은 필요 없고, 설치만 합니다.

**Windows (WSL2 터미널)**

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

### Docker 설치

Docker는 프로그램을 돌리는 데 필요한 것까지 한 상자에 담아 어디서나 똑같이 실행하게 해 주는 도구입니다.  
담아 둔 상자를 **이미지**, 그 상자를 실제로 돌리고 있는 것을 **컨테이너**라고 부릅니다.

"내 컴퓨터에서는 됐는데 서버에서는 안 된다"는 일을 막으려고 현장에서 많이 씁니다([더 보기, AWS](https://aws.amazon.com/ko/docker/)).

- 3일차에는 DB를 띄우는 데 씁니다.
  - DB(데이터베이스)는 데이터를 표로 저장해 두고 필요한 것만 꺼내 쓰는 프로그램입니다.
  - PostgreSQL이 그 가운데 하나입니다.
- 4일차에는 예측 모델을 이미지로 묶어 내 노트북의 가짜 AWS에 올려 봅니다.

| Windows | macOS |
|---|---|
| https://www.docker.com/products/docker-desktop/ 에서 **Docker Desktop for Windows** 설치 → 아래 **WSL 연결 켜기** | 같은 주소에서 **Docker Desktop for Mac**(Apple 칩 / Intel 칩 중 내 맥에 맞는 것) 설치. 따로 켤 것 없음 |

![Docker Desktop 내려받기 페이지. Download Docker Desktop에 마우스를 올리면 컴퓨터 종류별 설치 파일 목록이 나옵니다](img/setup-14-docker-download.jpg)

▲ **네모 1**: **Download Docker Desktop**에 마우스를 올리면 아래 목록이 나옵니다.

**네모 2**: Windows는 **Download for Windows – AMD64**를 누릅니다(ARM 칩 노트북은 그 아래 **ARM64**).  
맥은 위의 두 줄 가운데 내 칩에 맞는 것을 누릅니다.

**WSL 연결 켜기 (Windows만, 처음 한 번)** — 이걸 안 하면 WSL2(Ubuntu) 터미널에서 `docker` 명령이 안 보입니다.  
macOS는 할 일이 없습니다.

1. Docker Desktop 오른쪽 위 **톱니바퀴(Settings)** → 오른쪽 목록에서 **WSL integration**
2. **Enable integration with additional distros** 칸을 눌러 수업용 **Ubuntu-24.04**를 고릅니다
   - 칸 안에 `UBUNTU-24.04`가 보이면 됩니다
   - `--name dongui`로 만들었다면 `dongui`를 고릅니다
   - 기존에 쓰던 `Ubuntu`도 Docker를 쓰고 싶으면 같이 골라도 됩니다.  
     `docker-desktop`은 고르지 않습니다
   - 위의 *Enable integration with my default WSL distro* 스위치는 켜져 있든 꺼져 있든 괜찮습니다
3. 아래 **Apply & Restart Engine** 클릭 (엔진이 다시 켜질 때까지 잠깐 기다림)
4. 열려 있던 WSL2(Ubuntu) 터미널을 **모두 닫고 새로 열어** 아래 확인 명령을 칩니다.
   - 창을 새로 열지 않으면 `permission denied` 오류가 납니다.
   - 창을 닫으면 JupyterLab과 받는 중이던 `download.sh`도 꺼집니다.
   - 새 창에서 `cd ~/dongui-2026-winter-ai-camp-student/labs`로 갑니다.
   - `uv run jupyter lab --no-browser`를 치고 새로 나온 주소를 엽니다.
   - 모델을 덜 받았으면 탭을 하나 더 열어 `bash download.sh`도 다시 칩니다

![Docker Desktop 설정 → WSL integration. Enable integration with additional distros에서 Ubuntu(수업용은 Ubuntu-24.04)를 고르고 Apply & Restart Engine을 누릅니다](img/crop-docker-wsl.jpg)

▲ **네모 1**: 오른쪽 위 톱니바퀴(Settings)를 누릅니다.

**네모 2**: 오른쪽 목록에서 **WSL integration**을 누릅니다.

**네모 3**: **Enable integration with additional distros** 칸에서 수업용 Ubuntu를 고릅니다.  
이 그림에는 `UBUNTU`로 보이고, 수업용은 `UBUNTU-24.04`입니다.

**네모 4**: **Apply & Restart Engine**을 누릅니다.

> **이미 Rancher Desktop을 쓰고 있으면** Docker Desktop을 새로 설치하지 않아도 됩니다.  
> 아래 [회사에서는 Rancher Desktop](#회사에서는-rancher-desktop-무엇이-다른가요)의 "설정 세 가지"만 확인합니다.

설치 후 Docker Desktop을 실행해 두고, WSL2(Ubuntu) 터미널(Windows) 또는 터미널(macOS)에서 확인합니다.

```bash
docker --version
docker run --rm hello-world      # "Hello from Docker!" 가 나오면 성공
```

![docker 확인 화면. Hello from Docker!가 보이면 성공](img/setup-07-docker.jpg)

▲ **빨간 네모**: `Hello from Docker!`가 나오면 성공입니다.

| 증상 | 해결 |
|---|---|
| `Cannot connect to the Docker daemon`, `failed to connect to the docker API` | Docker Desktop 앱이 켜져 있는지 확인. Rancher Desktop이면 Container Engine이 `dockerd (moby)`인지도 확인 |
| (Windows) Docker Desktop이 안 켜지고 `Virtualization support not detected`, `Unexpected WSL error`, `HCS_E_HYPERV_NOT_INSTALLED` | [Windows 기능 켜기](#windows-기능-켜기-windows-1011-wsl2와-docker가-안-켜질-때) |
| (Windows) `permission denied while trying to connect to the docker API at unix:///var/run/docker.sock` | WSL 연결을 켜기 **전에** 열어 둔 WSL2(Ubuntu) 터미널이라 권한이 아직 반영 안 됨. WSL2(Ubuntu) 터미널을 **모두 닫고 새로 열기**. 그래도 같으면 PowerShell에서 `wsl --shutdown` 후 Ubuntu 다시 열기 |
| (Windows) 잘 되던 `docker`가 갑자기 `command not found`, 또는 WSL2(Ubuntu) 터미널을 열 때 `compinit: no such file or directory: .../vendor-completions/_docker` 경고 | Docker Desktop과 Ubuntu의 연결이 끊긴 것. Docker Desktop을 **완전히 종료**(작업 표시줄 오른쪽 고래 아이콘 → Quit)하고 다시 실행 → WSL2(Ubuntu) 터미널을 새로 열기. 그래도 같으면 PowerShell에서 `wsl --shutdown` 후 Docker Desktop 실행 → Ubuntu 열기 |
| (Windows) `explorer.exe .`·`powershell.exe` 등이 `MZ: not found` 또는 `Exec format error`로 안 됨 | WSL이 Windows 프로그램을 실행하는 설정이 풀린 것. PowerShell에서 `wsl --shutdown` 후 Ubuntu 다시 열기 |
| (Windows) Ubuntu에서 `docker` 명령을 못 찾음 | 위 **WSL 연결 켜기**에서 Ubuntu가 골라져 있는지 확인 → Apply → WSL2(Ubuntu) 터미널 새로 열기 |
| 노트북이 많이 느려짐 | 실습하지 않을 때는 `bash cleanup.sh`(labs 폴더)로 컨테이너를 끄고 Docker Desktop을 종료. 자세한 것은 [정리 가이드](cleanup-guide.md) 1절 |

### 회사에서는 Rancher Desktop: 무엇이 다른가요

수업에서는 **Docker Desktop**을 씁니다.  
가장 널리 쓰여 설명과 오류 해결법을 찾기 쉽고, 교육용은 무료이기 때문입니다.

그런데 **회사에 가면 이야기가 달라집니다.**  
회사 노트북에는 처음부터 **Rancher Desktop**을 설치하는 것을 권합니다.

**왜 그런가요: 라이선스(사용 조건)**

Docker 공식 문서에 적힌 Docker Desktop의 조건입니다([Docker Desktop 라이선스, 영어](https://docs.docker.com/subscription-billing/desktop-license/), 2026-12-24 확인).

| 무료 | 유료 구독이 필요 |
|---|---|
| 개인 사용, **교육**, 비상업 오픈소스 | **직원이 250명을 넘거나 1년 매출이 1,000만 달러를 넘는 회사**에서 업무에 쓸 때 |
| 작은 회사(직원 250명 미만**이고** 1년 매출 1,000만 달러 미만) | 정부 기관 |

- 매출 1,000만 달러는 약 130억 원입니다(2026년 12월 환율).  
  이름을 들어 본 회사는 대부분 유료 쪽입니다.
- **조건에 안 맞아도 설치는 그냥 됩니다.**
  - 막는 화면이 없어서 모르고 쓰기 쉽습니다.
  - 나중에 라이선스 위반으로 회사에 연락이 오면 회사 문제가 됩니다.
  - 그래서 처음부터 조건이 없는 것을 씁니다.
- 회사가 Docker 구독을 이미 샀다면 Docker Desktop을 써도 됩니다.  
  입사하면 "Docker Desktop을 써도 되나요?"를 먼저 물어봅니다.
- 유료인 것은 **Docker Desktop이라는 앱**입니다.  
  `docker` 명령과 이미지, Dockerfile이 유료라는 뜻이 아닙니다.

**무엇이 다른가요**

| | Docker Desktop | Rancher Desktop |
|---|---|---|
| 만든 곳 | Docker | SUSE (오픈소스, [Apache 2.0](https://github.com/rancher-sandbox/rancher-desktop)) |
| 회사에서 쓸 때 | 위 조건을 넘으면 유료 | **회사 크기와 상관없이 무료** |
| `docker build`, `docker run`, `docker compose` | 됨 | **똑같이 됨**(아래 설정 1번을 했을 때) |
| Dockerfile, 이미지 | 그대로 | **그대로. 고칠 것 없음** |
| Kubernetes(컨테이너 여러 개를 관리하는 도구) | 필요하면 켬 | 들어 있음. 안 쓰면 꺼야 가벼움 |
| Windows | 10과 11 | **11만** ([설치 조건, 영어](https://docs.rancherdesktop.io/getting-started/installation)) |
| 자료와 도움말 | 많음 | 적은 편 |

둘 다 하는 일은 같습니다.  
Windows와 macOS에는 컨테이너를 바로 돌릴 수 없어서, 안에 작은 리눅스를 하나 켜고 그 위에서 Docker를 돌려 줍니다.

그래서 이 수업에서 배운 명령과 만든 이미지는 회사에서 Rancher Desktop으로 바꿔도 그대로 씁니다.  
이 과정의 3일차 DB와 4일차 예측 서버 이미지도 맥의 Rancher Desktop에서 고치지 않고 돌려 확인했습니다.

Windows의 Rancher Desktop은 직접 해 보지 않았고, 설정 이름과 하는 일만 공식 문서와 공개된 소스 코드로 확인했습니다.

**Rancher Desktop을 쓸 때 설정 세 가지** (https://rancherdesktop.io 에서 설치)

1. **Preferences → Container Engine → General**에서 **`dockerd (moby)`** 를 고르고 **Apply**를 누릅니다.
   - `containerd`로 되어 있으면 `docker` 명령이 안 됩니다.
   - 바꾸면 전에 받아 둔 이미지와 컨테이너가 안 보이는데, 되돌리면 다시 나옵니다([공식 설명(영어)](https://docs.rancherdesktop.io/ui/preferences/container-engine/general)).
2. **Preferences → Kubernetes**에서 **Enable Kubernetes**를 끕니다.  
   이 수업에서는 쓰지 않고, 켜 두면 메모리를 더 씁니다.
3. (Windows만) **Preferences → WSL → Integrations**에서 수업용 **`Ubuntu-24.04`** 를 켭니다.

두 앱은 **함께 켜 둘 수 없습니다.**  
하나를 끄고 다른 하나를 켭니다.

가이드에서 "Docker Desktop을 켭니다"라고 하면 Rancher Desktop을 켜면 됩니다.

### 실습 데이터

수업용 전력 데이터는 내려받지 않고 **직접 만듭니다**(약 20초).  
누가 만들어도 똑같은 데이터가 나옵니다.

**`setup.sh`를 돌렸다면 이미 만들어져 있어 건너뜁니다.**  
`ls ~/dongui-2026-winter-ai-camp-student/labs/data/power`로 확인합니다.

지웠거나 다시 만들 때만 아래를 실행합니다.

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

**실제 수집 데이터**(데이톤 데이터, 수업용과 같은 형식)는 팀 프로젝트 때 씁니다.  
내 실습 서버에는 `data/power_daton/`에 이미 들어 있습니다.  
내 노트북으로 하는 사람은 5일차에 과정 슬랙 채널에 올라오는 링크에서 `power_daton.zip`을 받아 `labs/data/power_daton/`에 풉니다.

방법은 [프로젝트 안내](project-guide.md)의 "실제 데이터 받기"에 있습니다.  
교육용으로 받은 데이터라 외부에 올리지 않습니다.

---

## 실습 노트북 여는 법

실습은 Jupyter 노트북(`.ipynb`)으로 합니다.  
여기서 노트북은 컴퓨터가 아니라, 설명과 코드를 한 화면에 담은 실습 파일입니다.

편한 방법 하나를 고르세요.  
둘 다 같은 실습 환경(`labs/.venv`)을 씁니다.

### 방법 1. 브라우저 (JupyterLab)

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
uv run jupyter lab
```

브라우저가 열리면 왼쪽 목록에서 노트북을 엽니다.  
셀을 고르고 **Shift + Enter**로 실행합니다.

끝낼 때는 터미널에서 `Ctrl + C`를 두 번 누릅니다.

![JupyterLab에서 00_check_notebook을 실행한 화면. "실습 환경(.venv) 사용: True"가 보이면 준비 완료](img/crop-jupyterlab.jpg)

▲ **네모 1**: 왼쪽 목록에서 `00_check_notebook.ipynb`를 두 번 눌러 엽니다.

**네모 2**: 첫 셀을 실행해 `실습 환경(.venv) 사용: True`가 나오면 준비가 끝난 것입니다.  
아래쪽 분홍 바탕의 `[안내]` 줄은 오류가 아니라, API 키를 넣기 전이라 로컬 모델이 대신 답했다는 뜻입니다.

> Windows(WSL)에서 브라우저가 자동으로 안 열리면, 터미널에 나온 `http://localhost:8888/lab?token=...` 주소를 Windows 브라우저에 붙여 넣습니다.

| 증상 | 해결 |
|---|---|
| 브라우저에 `Password or token` 칸이 나옴 | 비밀번호를 만든 적이 없으니 칠 것도 없습니다.<br>주소에서 `token=` 뒤가 빠졌거나 예전에 켰을 때의 주소입니다.<br>터미널에 나온 주소를 끝까지 복사해 엽니다.<br>주소가 안 보이면 새 터미널의 labs 폴더에서 `uv run jupyter server list`를 치면 다시 나옵니다 |
| `Server Connection Error` 창이 뜸, 또는 "사이트에 연결할 수 없음"(`ERR_CONNECTION_REFUSED`) | JupyterLab이 꺼진 것입니다(켜 둔 터미널을 닫으면 같이 꺼집니다). 위 명령으로 다시 켜고, 새로 나온 주소를 엽니다 |
| `The port 8888 is already in use`가 나오고 주소가 `8889`로 바뀜 | 대개 JupyterLab을 이미 켜 두었는데 하나 더 켠 것입니다.<br>이 창에서 `Ctrl + C`를 두 번 눌러 끄고 먼저 켠 것을 씁니다.<br>먼저 켠 창을 못 찾으면 labs 폴더에서 `uv run jupyter server stop 8888`로 끄고 다시 켭니다.<br>슬라이드의 노트북 링크는 `8888`에서만 열립니다 |

### 방법 2. Kiro IDE

1. **확장 설치** (처음 한 번): Kiro 왼쪽 확장(Extensions) 메뉴에서 **Python**(ms-python)과 **Jupyter**(ms-toolsai)를 검색해 설치합니다.  
   터미널로 하려면(macOS 터미널, Windows는 PowerShell):

```bash
kiro --install-extension ms-python.python
kiro --install-extension ms-toolsai.jupyter
```

> macOS에서 `kiro: command not found`가 나오면 확장 메뉴에서 설치하면 됩니다.  
> 또는 Kiro에서 `Cmd + Shift + P` → `Shell Command: Install 'kiro' command in PATH` 후 터미널을 다시 엽니다.

2. **Restricted Mode(제한 모드) 끄기** (처음 한 번): Kiro는 처음 여는 폴더를 제한 모드로 열어 Python·Jupyter 확장을 꺼 둡니다.  
   실습 중 계속 뜨지 않게 꺼 둡니다.
   - `Cmd/Ctrl + ,` 로 설정 열기 → 검색창에 `workspace trust enabled` → **Security › Workspace › Trust: Enabled** 체크 해제

     ![설정에서 workspace trust를 찾은 화면](img/setup-19-trust.jpg)

     ▲ **네모 1**: 검색 칸에 `workspace trust enabled`를 넣습니다.

     **네모 2**: 체크 칸이 비어 있으면 된 것입니다(그림은 끈 뒤의 모습).
   - 설정 파일로 하려면 Kiro 사용자 설정(`settings.json`)에 `"security.workspace.trust.enabled": false` 를 넣습니다.
   - 이 설정은 Kiro로 여는 **모든 폴더**에 적용됩니다.  
     출처를 모르는 저장소를 열 때는 조심하고, 발표(1/15)가 끝난 뒤 다시 켜도 됩니다([정리 가이드](cleanup-guide.md) 4절).
3. Kiro에서 **`labs` 폴더**를 엽니다(File → Open Folder).
   - 오른쪽 아래에 `A git repository was found in the parent folders ...` 알림이 뜨면 **Never**를 누릅니다.
   - 바깥 폴더의 변경 기록까지 보여 줄지 묻는 것이고, 수업에는 필요 없습니다.
4. 확장을 방금 설치했다면 `Cmd/Ctrl + Shift + P` → **Developer: Reload Window** 로 창을 다시 불러옵니다.
5. `00_check_notebook.ipynb`를 열고 오른쪽 위 **Select Kernel** → **Python Environments...** → **`.venv`** 를 고릅니다.
6. 셀을 **Shift + Enter**로 실행해 `실습 환경(.venv) 사용: True`가 나오면 완료입니다.  
   막히면 같은 화면에서 Kiro 채팅으로 바로 질문할 수 있습니다.

![Kiro IDE에서 노트북을 연 화면의 오른쪽 위. 고른 커널 이름이 보입니다](img/crop-kiro-kernel-name.jpg)

▲ **네모 1**: 오른쪽 위의 이 자리를 눌러 커널을 고릅니다.  
그림은 고른 뒤라서 커널 이름(**Python 3 (ipykernel)**)이 보입니다.

![Kiro IDE에서 00_check_notebook의 첫 셀을 실행한 화면(Windows)](img/crop-kiro-true.jpg)

▲ **네모 2**: `실습 환경(.venv) 사용: True`가 나오면 완료입니다.

| 증상 | 해결 |
|---|---|
| 커널 목록에 "Install Python"만 보임 | 화면 아래 **Restricted Mode** 표시가 있으면 2번(제한 모드 끄기)을 하고 Reload Window |
| 확장을 설치했는데 커널 목록이 비어 있음 | Reload Window |
| 목록에 `.venv`가 없음 | 터미널에서 `uv sync --inexact` 후 Reload Window. 그래도 없으면 `Python: Select Interpreter` → Enter interpreter path → `labs/.venv/bin/python` |

> **Windows**: Kiro IDE는 Windows에, 실습 폴더는 WSL(Ubuntu) 안에 있습니다.
> - Kiro IDE에서 File → Open Folder → 아래쪽 **폴더** 칸에 `\\wsl.localhost\Ubuntu-24.04\home\내이름\dongui-2026-winter-ai-camp-student\labs` 를 넣어 엽니다.
>   - `내이름`은 Ubuntu 사용자 이름입니다.
>   - WSL2 터미널에서 `explorer.exe .`를 치면 지금 폴더가 탐색기로 열려 주소를 복사할 수 있습니다.
> - 폴더를 열자마자 **"An Invalid Python interpreter is selected"** 알림이 뜨면 닫습니다.  
>   실습용 Python은 Ubuntu 안에 있어 Windows 쪽에서는 못 쓴다는 뜻이고, 아래 방법으로 실행하면 됩니다.
> - 이렇게 열면 **파일 보기·고치기, Kiro 채팅, Steering, Specs**는 그대로 됩니다.
> - **노트북 실행**: Windows에서는 위 5번의 **Python Environments...** 에 `.venv`가 나오지 않습니다("Install Python"만 보임).  
>   대신 Ubuntu에서 켠 JupyterLab에 연결합니다.
>   1. WSL2(Ubuntu) 터미널에서 `cd ~/dongui-2026-winter-ai-camp-student/labs && uv run jupyter lab --no-browser` 를 실행합니다.  
>      화면에 나온 `http://localhost:8888/lab?token=...` 주소를 복사합니다.  
>      이 창은 켜 둡니다.
>   2. Kiro에서 노트북 오른쪽 위 **Select Kernel** → **Existing Jupyter Server...** → 복사한 주소를 붙여 넣고 Enter → 이름을 묻는 칸은 비운 채 Enter → **Python 3 (ipykernel)** 을 고릅니다.
>   3. 셀을 실행해 `실습 환경(.venv) 사용: True`가 나오면 됩니다.
>      - 위 그림이 이렇게 실행한 화면입니다.
>      - 번거로우면 **방법 1(브라우저)** 을 써도 같습니다.
>
>   ![uv run jupyter lab --no-browser를 실행한 터미널. 맨 아래에 복사할 주소가 나옵니다](img/setup-12-jupyter-url.jpg)
>
>   ▲ **빨간 네모**: WSL2(Ubuntu) 터미널에서 복사할 주소입니다.  
>   `http://localhost:8888/lab?token=`으로 시작하는 줄을 끝까지 복사합니다(그림은 `token=` 뒤의 긴 글자를 줄여 적었습니다).
>
>   ![Select Kernel을 누르면 나오는 목록. Windows에서는 Existing Jupyter Server...를 고릅니다](img/crop-kiro-kernel.jpg)
>
>   ▲ **빨간 네모**: **Select Kernel**을 누른 뒤 **Existing Jupyter Server...** 를 고릅니다.
>
> - **터미널과 Kiro가 실행하는 명령**: 터미널 기본값을 **Ubuntu-24.04 (WSL)** 로 바꿔 둡니다.  
>   방법은 [Kiro 가이드 3단계 'Windows: Kiro가 Ubuntu(WSL2)를 쓰게 맞추기'](kiro-setup-guide.md#windows-kiro가-ubuntuwsl2를-쓰게-맞추기)에 있습니다.  
>   그래야 Kiro가 `uv`·`aws`·`npm`을 Ubuntu에서 실행합니다(안 바꾸면 PowerShell에서 실행해 못 찾습니다).
> - **Hook**: Kiro는 Hook 명령을 터미널 기본값과 상관없이 Windows 쪽에서 실행합니다.  
>   그래서 2일차에는 `forecast-check.json` 대신 **`forecast-check-windows.json`** 을 켭니다.  
>   Ubuntu로 넘겨 실행하는 명령이 들어 있습니다.

## 3일차부터 WSL2로 실습하기

WSL2를 **이미 설정한 사람**이 보는 순서입니다.  
아직이면 수업은 [내 실습 서버](stuck-guide.md#내-실습-서버로-실습하기)로 하고, 설치는 집에서 [1단계](#1단계-기본-환경)부터 합니다.

- 실습 서버와 내 PC 중 **편한 곳 하나**로 하면 됩니다.  
  둘 다 써도 됩니다.
- 실습 서버에는 그래픽카드가 없습니다.  
  내 PC에 그래픽카드(RTX 2060 등)가 있으면 로컬 모델은 내 PC가 더 빠릅니다.
- **파일은 저절로 옮겨지지 않습니다.**  
  서버에서 고친 노트북은 서버에, 내 PC에서 고친 노트북은 내 PC에 남습니다.  
  노트북은 앞 날에 만든 파일을 쓰지 않으니 옮기지 않아도 됩니다.
- Gemini 키도 내 PC의 `labs/.env`에 따로 넣습니다(4-2의 ③).

### 수업 날 켜는 순서

1. Windows 시작 메뉴에서 **Docker Desktop**을 켭니다.  
   3일차에 쓰는 DB가 이 안에서 돕니다.
2. 시작 메뉴에서 **Ubuntu 24.04**를 엽니다.  
   이것이 WSL2 터미널입니다. 아래 명령은 모두 여기에 칩니다.
3. 새 자료를 받습니다.  
   `git stash`는 내가 고친 것을 따로 보관하는 명령입니다. 지워지지 않습니다.

   ```bash
   cd ~/dongui-2026-winter-ai-camp-student
   git stash
   git pull
   ```

4. 모델과 Docker 이미지를 받습니다.

   ```bash
   cd ~/dongui-2026-winter-ai-camp-student/labs
   bash download.sh
   ```

   - Ollama가 꺼져 있으면 켭니다. 비밀번호를 물으면 Ubuntu 비밀번호를 칩니다.
   - 로컬 모델(`gemma3`)과 임베딩 모델(`bge-m3`), Docker 이미지를 받습니다.
   - 받아 둔 것은 건너뜁니다.
   - 끝에 `⏳ 화면 패키지`가 남아도 됩니다. 4일차에 쓰는 것입니다.
5. 3일차 DB를 켭니다. 괄호까지 함께 칩니다.

   ```bash
   (cd day3 && docker compose up -d)
   ```

   `pgvector`와 `floci` 두 줄이 `Started`나 `Running`이면 켜진 것입니다.
6. 노트북을 켭니다.

   ```bash
   uv run jupyter lab
   ```

   터미널에 나온 `http://localhost:8888/lab?token=...` 주소를 브라우저에서 엽니다.  
   왼쪽 목록에서 `day3` 폴더로 들어갑니다. 커널은 고르지 않아도 됩니다.

끝낼 때는 JupyterLab을 켠 창에서 `Ctrl + C`를 두 번 누릅니다.  
이어서 `bash cleanup.sh`를 치고 Docker Desktop을 끕니다.

### 내 그래픽카드로 답하기

노트북 첫 코드 셀에서 답할 모델을 고릅니다.  
처음에는 맨 윗줄의 Gemini가 켜져 있습니다.

`ollama:gemma3:4b` 줄을 찾아 맨 앞의 `# `을 지우고, 그 셀을 다시 실행합니다.

```python
os.environ["LLM_PROVIDER"] = "ollama:gemma3:4b"
```

- 여러 줄이 켜져 있으면 **아래에 있는 줄**이 이깁니다.
- 되돌리려면 그 줄 앞에 `# `을 다시 붙이고 실행합니다.
- 임베딩(노트북 3-2, 3-3)은 처음부터 `ollama:bge-m3`입니다. 고치지 않아도 내 PC가 계산합니다.
- 그래픽카드를 쓰고 있는지는 `uv run python -m common.hardware --test`로 봅니다.
- 그래픽카드가 없으면 로컬 모델이 느립니다. Gemini를 그대로 씁니다.

### 수업 자료와 다른 점

| 3일차부터 자료에 나오는 것 | WSL2에서는 |
|---|---|
| 내 실습 서버 주소 열기 | 위의 "수업 날 켜는 순서" |
| 새 터미널은 처음부터 `labs` 폴더 | 새 터미널마다 `cd ~/dongui-2026-winter-ai-camp-student/labs`를 먼저 칩니다 |
| **포트(PORTS)** 탭의 3000, 7860 | 브라우저에서 `http://localhost:3000`, `http://127.0.0.1:7860`을 엽니다 |
| `kiro-cli` | `kiro-cli --v3`로 켭니다. 처음이면 `bash kiro-login.sh`로 로그인합니다 |
| Kiro가 묻지 않고 실행함 | 내 PC에서는 실행하기 전에 물어봅니다. 읽어 보고 **Allow once**를 고릅니다 |
| `data/power_daton/`의 실제 데이터 | 5일차에 슬랙에 올라오는 링크로 받습니다([프로젝트 안내](project-guide.md)) |

막히면 [WSL2로 하다 막혔을 때](stuck-guide.md#wsl2로-하다-막혔을-때)의 표를 봅니다.

## 마지막 점검

```bash
cd ~/dongui-2026-winter-ai-camp-student/labs
uv run check.py
```

맨 아래 **요약** 줄을 과정 슬랙 채널에 붙여 넣습니다.  
예:

```
my-laptop · wsl2 · 1단계 OK | 2단계 OK | 3단계 OK | 4단계 OK | 5단계 주의
```

- `실패`가 있으면 맨 아래에 빨간 **[실패] 문제가 있습니다** 줄이 나옵니다.
  - 그 단계의 `→` 안내를 따라 고친 뒤 다시 실행하세요.
  - 해결이 안 되면 [막혔을 때](stuck-guide.md)의 순서대로 합니다.
- `주의`는 대부분 지금은 괜찮습니다(예: 5단계의 실제 수집 데이터 없음. 5일차에 받습니다).  
  다만 5단계의 `AWS CLI`가 `없음`이면 위 5단계의 설치 명령으로 설치합니다.

## 다 끝났다면 — 자율 실습

노트북 **`day1/1_05_missions.ipynb`** 를 엽니다.  
JupyterLab 왼쪽 파일 목록에서 `day1` → `1_05_missions.ipynb`입니다.

여는 법은 위 "실습 노트북 여는 법"에 있습니다.  
미션 네 개가 들어 있고, 셀을 위에서부터 실행하면 됩니다.

![JupyterLab에서 day1 폴더에 들어가 1_05_missions.ipynb를 연 화면](img/crop-jupyter-day1.jpg)

▲ **네모 1**: 왼쪽 목록에서 `day1` 폴더를 두 번 눌러 들어가면 목록 위에 `/ day1 /`이 보입니다.

**네모 2**: `1_05_missions.ipynb`를 두 번 눌러 엽니다.

1. **미션 A. LLM과 대화하기**: 궁금한 것을 직접 물어보고, 답 길이 한도와 모델을 바꿔 보기(세 모델 견주기는 노트북 1-4의 3절에 있습니다)
2. **미션 B. Kiro에게 그래프 코드 시키기**: 노트북에 적힌 문장을 Kiro 채팅창에 붙여 넣어 설비별 평균 전력 막대그래프 코드를 받고, 새 셀에서 실행하기
3. **미션 C. 숫자 → LLM 요약 → 웹 화면**: 설비를 고르면 한 주 사용량을 집계하고 LLM이 요약해 주는 화면(Gradio)을 띄우기
4. **미션 D. 모델이 커지면 무엇이 달라지나**: 같은 질문을 크기가 다른 모델에 던져 답과 속도를 견주기
5. 옆 사람이 막혀 있으면 도와주세요.  
   가장 빠른 도움이 됩니다.
