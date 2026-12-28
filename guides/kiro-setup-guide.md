# Kiro 설치·로그인 가이드 (IDE + CLI)

Kiro IDE 설치·로그인 절차에 **Kiro CLI** 설치·로그인을 추가한 학생용 안내입니다.


## Kiro가 뭔가요?

**Kiro**는 AI와 함께 코드를 쓰는 도구입니다.  
말로 시키면 파일을 읽고, 코드를 고치고, 명령을 실행한 뒤 결과를 보고 이어서 합니다.

답만 주는 채팅과 달리 이렇게 스스로 여러 단계를 하는 AI를 **에이전트**라고 합니다.  
코드 쓰는 일을 맡으면 코딩 에이전트라고 부릅니다.

Cursor, Claude Code도 같은 종류입니다.

왜 쓰나요?  
이 과정은 개발자가 아닌 사람도 서비스를 만들어 봅니다.

- **Kiro가 하는 일**: 코드 쓰기
- **우리가 하는 일**: 무엇을 만들지 정하고, 결과가 맞는지 확인하기

| | 뜻 | 언제 쓰나 |
|---|---|---|
| **IDE** | 코드를 쓰고 실행하는 편집기 프로그램.<br>파일 목록, 편집 화면, 채팅 창이 한 화면에 있습니다 | 파일을 보면서 고칠 때 |
| **CLI** | 터미널에서 글자로 쓰는 프로그램.<br>명령은 `kiro-cli` | 터미널에서 바로 묻고 시킬 때 |

더 보기: [AI 에이전트란? (AWS)](https://aws.amazon.com/ko/what-is/ai-agents/) · [Kiro 문서 (영어)](https://kiro.dev/docs/)

## 이 가이드에서 쓰는 값

- **Start URL**: 우리 과정 전용 로그인 화면의 주소입니다.
- **Region**: 그 로그인을 맡은 AWS 컴퓨터가 있는 지역입니다(`us-east-1`은 미국 동부).

뜻은 몰라도 되고 그대로 넣으면 됩니다.

| 항목 | 값 | 비고 |
|---|---|---|
| Start URL | `https://ssoins-7223119e98b6d24a.us-east-1.portal.amazonaws.com` | 복사해서 그대로 붙여 넣습니다 |
| Region | `us-east-1` | Kiro IDE 로그인에서는 비워 두어도 됩니다 |
| 사용자 이름 | 각자 신청한 **이메일 주소** | |

## 전체 순서

| 단계 | 내용 | Windows | macOS |
|---|---|---|---|
| 1 | 계정 활성화 (비밀번호 설정) | 공통 | 공통 |
| 2 | Access Portal 로그인 확인 | 공통 | 공통 |
| 3 | Kiro IDE 설치·로그인 | Windows용 설치 파일.<br>Windows 11은 먼저 Smart App Control 확인.<br>로그인 뒤 **Kiro가 Ubuntu(WSL2)를 쓰게 맞추기** | macOS용 설치 파일 |
| 4 | Kiro CLI 설치·로그인 | **WSL2(Ubuntu) 안에서** | 터미널에서 |
| 5 | 동작 확인 | 공통 | 공통 |
| 6 | Powers·MCP 연결 (AWS 지식, 브라우저) | IDE와 CLI에 **각각** 등록 | 한 번 등록하면 IDE·CLI 공통 |

---

## 1. 계정 활성화

1. 데이톤(운영자)이 Kiro에 등록하면 메일이 옵니다.  
   **안 보이면 스팸함을 꼭 확인**하세요.
   - 보낸 곳: `no-reply@login.awsapps.com`
   - 제목: **"Reset your password for AWS IAM Identity Center"**
2. 메일의 **Reset password** 버튼을 눌러 새 비밀번호를 정합니다.
   - 8~64자, 대문자·소문자·숫자·기호를 모두 포함
3. 메일 링크는 **1시간 뒤 만료**됩니다.
   - 만료됐으면 [막혔을 때의 'Kiro 계정 문제'](stuck-guide.md#kiro-계정-문제)대로 과정 슬랙 채널에 글을 남깁니다.

## 2. Access Portal 로그인 확인

1. 브라우저에서 Start URL(`https://ssoins-7223119e98b6d24a.us-east-1.portal.amazonaws.com`)을 엽니다.
2. 사용자 이름(이메일)과 방금 정한 비밀번호로 로그인합니다.
3. "AWS 액세스 포털로 이동했습니다" 화면이 나오면 성공입니다.


## 3. Kiro IDE 설치·로그인

### Windows 11: 설치하기 전에 Smart App Control 확인

Windows 11에는 서명이 없는 프로그램을 막는 **스마트 앱 컨트롤(Smart App Control)** 이 있습니다.  
이것이 켜져 있으면 **Kiro IDE가 열리지 않습니다**.

Kiro IDE 안의 일부 파일에 서명이 없어서 Windows가 막기 때문입니다(Kiro IDE 1.7.61에서 확인).  
Windows 10에는 이 기능이 없습니다.

1. 시작 메뉴에서 **Windows 보안**을 열고 **앱 및 브라우저 컨트롤** → **스마트 앱 컨트롤 설정**을 봅니다.
2. **꺼짐**이면 아래 "설치"로 넘어갑니다.
3. **켜짐**이면 아래 둘 중 하나를 고릅니다.
   - 앱 하나만 골라 허용하는 방법은 없습니다(Microsoft 안내).

| 선택 | 하는 일 | 알아 둘 것 |
|---|---|---|
| 스마트 앱 컨트롤을 끄고 Kiro IDE를 씁니다 | 같은 화면에서 **끄기**.<br>끄고 나면 재부팅 없이 바로 Kiro IDE가 열립니다 | 서명 없는 앱을 막아 주는 보호가 꺼집니다.<br>백신(Microsoft Defender)은 따로 동작하는 기능이라 그대로입니다.<br>Microsoft는 최근 Windows 업데이트에서는 다시 켤 수 있다고 안내합니다.<br>PC 상태에 따라 초기화가 필요할 수 있습니다.<br>발표(1/15)가 끝난 뒤 다시 켜는 법은 [정리 가이드](cleanup-guide.md) 4절 |
| 켠 채로 둡니다 | Kiro IDE는 설치하지 않고 **Kiro CLI**(4단계, WSL2 터미널)와 브라우저 JupyterLab으로 실습합니다 | Kiro IDE 화면이 필요한 실습은 강사 화면으로 함께 봅니다 |

- 켜짐도 꺼짐도 아니면(평가) 그대로 설치해 봅니다.  
  나중에 아래 알림이 뜨면 그때 위 표에서 고릅니다.
- 이미 Kiro를 실행했다가 **"스마트 앱 컨트롤이 이 앱의 일부를 차단했습니다"** 알림이 떴다면 이 경우입니다.
  - 알림이 사라졌으면 Windows 보안 → 바이러스 및 위협 방지 → 보호 기록에서 다시 볼 수 있습니다.
- **다른 수업 도구는 막히지 않습니다.**
  - Docker Desktop과 Windows Terminal은 서명이 있습니다.
  - Python·uv·Ollama·Node.js·Kiro CLI는 Ubuntu(WSL) 안에서 도는 프로그램이라 대상이 아닙니다.
- WSL2(Ubuntu) 터미널에서 `uv run check.py`를 돌리면 3단계에 지금 상태(켜짐·꺼짐)가 나옵니다.
- Microsoft 설명: https://support.microsoft.com/ko-kr/topic/what-is-smart-app-control-285ea03d-fa88-4d56-882e-6698afdb7003

### 설치

1. https://kiro.dev/downloads/ 에서 내 OS용 파일을 받습니다.
   - **Windows 10·11**: **User Installer**를 고릅니다(관리자 권한 없이 설치됨).
   - **macOS**: Apple Silicon(M1 이후)·Intel 중 내 노트북에 맞는 것.
2. 설치 후 Kiro를 실행합니다.

![kiro.dev/downloads 페이지의 IDE 칸. macOS는 Download IDE(또는 내 칩에 맞는 DMG), Windows는 Windows 탭을 누릅니다. 페이지 위쪽의 CLI·Crew 칸은 IDE가 아닙니다](img/kiro-01-download.jpg)

▲ **네모 1**: macOS는 **Download IDE**를 누릅니다(또는 아래에서 내 칩에 맞는 **DMG**).  
**네모 2**: 이 그림은 **macOS** 탭이 골라진 화면입니다.

Windows는 **Windows** 탭을 봅니다(아래 그림).

![kiro.dev/downloads를 Windows에서 연 화면의 IDE 칸. Windows 탭이 골라져 있고, x64·ARM64 줄에 User와 System이 있습니다](img/kiro-06-download-windows.jpg)

▲ **네모 1**: Windows에서 열면 **Windows** 탭이 골라져 있습니다.  
**네모 2**: `x64` 줄의 **User**가 User Installer입니다(이것을 눌러 받습니다).

ARM 칩 노트북은 `ARM64` 줄의 **User**를 누릅니다.

### 로그인

1. 첫 화면에서 **Sign in**을 누릅니다.
   - 기본 브라우저에 Kiro 로그인 화면이 열립니다.
   - 안 열리면 Kiro 창에 나온 `https://app.kiro.dev/signin...` 링크를 누릅니다.

   ![Kiro IDE를 처음 실행한 화면. 가운데 Sign in 단추를 누릅니다](img/crop-kiro-02-signin.jpg)

   ▲ **빨간 네모**: 가운데 **Sign in**을 누릅니다.

2. 브라우저의 "Choose a way to sign in/sign up"에서 맨 아래 **Your organization**을 누릅니다.
   - Google·GitHub·Builder ID가 아닙니다.

   ![브라우저에 열린 Kiro 로그인 화면. 맨 아래 Your organization을 누릅니다](img/kiro-03-choose.jpg)

   ▲ **빨간 네모**: 맨 아래 **Your organization**을 누릅니다.

3. "Sign in with your organization" 화면을 채웁니다.
   - **Work email or start URL** 칸에 Start URL(`https://ssoins-7223119e98b6d24a.us-east-1.portal.amazonaws.com`)을 넣습니다.
   - 리전은 그 아래 **Select AWS region - optional**을 펼쳐 `us-east-1`을 넣거나 비워 둡니다.
   - **Continue**를 누릅니다.

   ![Sign in with your organization 화면. 칸에 Start URL을 넣고 Continue](img/kiro-04-organization.jpg)

   ▲ **네모 1**: **Work email or start URL** 칸에 Start URL을 넣습니다.  
   **네모 2**: **Continue**를 누릅니다.

4. AWS **로그인** 화면이 나오면 **사용자 이름**에 등록한 이메일을 넣고 **다음**을 누릅니다.
   - 이어서 1단계에서 정한 비밀번호를 넣습니다.
5. **"Kiro IDE이(가) 데이터에 액세스하도록 허용하시겠습니까?"** 에서 **액세스 허용**을 누릅니다.
6. Kiro로 돌아와 로그인·구독 확인이 되면 끝입니다.
7. 처음 한 번 **Import configuration** 화면이 나오면 맨 아래 **Skip All**을 누릅니다.
   - VS Code라는 다른 편집기의 설정을 옮겨 오는 화면이라 우리는 쓰지 않습니다.

### Windows: Kiro가 Ubuntu(WSL2)를 쓰게 맞추기

Kiro IDE는 Windows 프로그램이고, 실습 도구(`uv`, Python, `aws`)는 Ubuntu(WSL2) 안에 있습니다.  
그대로 두면 Kiro가 명령을 PowerShell에서 실행해서 `uv`를 찾지 못합니다.

**1일차에 아래를 맞춰 둡니다.**  
macOS는 건너뜁니다.

1. **실습 폴더 열기**: File → Open Folder를 누르고, 아래쪽 **폴더** 칸에 이 주소를 넣습니다.  
   `\\wsl.localhost\Ubuntu-24.04\home\내이름\dongui-2026-winter-ai-camp-student\labs`
   - `내이름`은 Ubuntu 사용자 이름입니다.
   - WSL2(Ubuntu) 터미널에서 실습 폴더로 가서 `explorer.exe .`를 치면 탐색기가 열려 주소를 복사할 수 있습니다.

   ![Kiro의 폴더 열기 창 (Windows)](img/crop-kiro-14-open-folder.jpg)

   ▲ **네모 1**: 아래쪽 **폴더** 칸에 주소를 넣습니다.  
   `내이름` 자리는 내 Ubuntu 사용자 이름입니다.

   **네모 2**: 창의 오른쪽 아래 **Select folder**를 누릅니다.

   한글 Windows에서는 `\`가 `₩`로 보이지만 같은 글자입니다.
2. **터미널 기본값을 Ubuntu로**: `Ctrl + Shift + P`를 누르고 `Terminal: Select Default Profile`을 입력해 고릅니다.
   - 목록에서 **Ubuntu-24.04 (WSL)** 을 고릅니다.
   - 수업용 Ubuntu를 다른 이름으로 만들었다면 그 이름을 고릅니다.

   ![터미널 기본값을 고르는 목록](img/crop-kiro-11-terminal-profile.jpg)

   ▲ **빨간 네모**: Ubuntu 줄을 고릅니다.

   이 그림을 찍은 PC에서는 이름이 **Ubuntu (WSL)** 입니다.  
   여러분 화면에는 **Ubuntu-24.04 (WSL)** 로 나옵니다.
3. **확인**: `` Ctrl + ` `` 로 터미널을 엽니다.
   - 아래처럼 실습 폴더 경로가 보이는 Ubuntu 프롬프트가 나오면 됩니다.
   - `uv --version`을 쳐서 버전이 나오는지 봅니다.

   ![맞춘 뒤 Kiro에서 연 터미널. 탭 이름이 wsl이고 실습 폴더에서 Ubuntu 프롬프트로 시작합니다](img/kiro-05-wsl-terminal.jpg)

   ▲ **네모 1**: 터미널 이름이 **wsl**로 시작합니다.  
   **네모 2**: 실습 폴더 경로(`~/dongui-2026-winter-ai-camp-student/labs`)가 보이는 Ubuntu 프롬프트입니다.

| | 맞추기 전 | 맞춘 뒤 |
|---|---|---|
| Kiro가 실행하는 명령 | PowerShell에서 실행 → `uv`·`aws`를 못 찾음 | Ubuntu(WSL2)에서 실행 |
| 새로 여는 터미널 | PowerShell | Ubuntu(WSL2), 실습 폴더에서 시작 |

- 이 설정은 한 번만 하면 Kiro로 여는 모든 폴더에 적용됩니다(4일차 서비스 폴더 포함).
- **노트북 실행**은 Ubuntu에서 켠 JupyterLab에 연결합니다.
  - [세팅 가이드 '방법 2. Kiro IDE'](setup-guide.md#방법-2-kiro-ide)의 Windows 안내를 봅니다.
- **Hook**(2일차)은 이 설정과 상관없이 Windows 쪽에서 실행됩니다.
  - 그래서 Windows용 Hook 파일을 따로 넣어 두었습니다(`labs/.kiro/hooks/forecast-check-windows.json`).
  - 2일차에 그 파일을 켭니다.
- WSL2(Ubuntu) 터미널에서 `uv run check.py`를 돌리면 3단계의 **Kiro 터미널 기본값** 줄에 이 설정이 됐는지 나옵니다.

## 4. Kiro CLI 설치·로그인

CLI는 터미널에서 Kiro와 대화하며 코드를 만드는 도구입니다.  
이 과정에서는 **Windows도 WSL2(Ubuntu) 안에서** 설치해, 맥과 같은 명령으로 실습합니다.

> Windows 11은 PowerShell용 CLI도 있지만, Windows 10은 지원하지 않습니다.  
> 수업에서는 모두 WSL2로 통일합니다.

### 4-1. 터미널 열기

| Windows | macOS |
|---|---|
| **WSL2(Ubuntu) 터미널** 열기(수업용 Ubuntu-24.04).<br>Windows Terminal 탭 옆 `∨`, 또는 시작 메뉴의 Ubuntu 24.04.<br>(1일차 2교시에 WSL2 설치 완료 상태) | **터미널** 앱 실행 |

**Windows(WSL)만**: 먼저 Ubuntu 버전을 확인합니다.  
Kiro CLI는 glibc 2.34 이상이 필요해서 **Ubuntu 22.04 이상**이어야 합니다.

```bash
lsb_release -d     # Ubuntu 24.04 면 OK (다르면 세팅 가이드 1단계의 "이미 WSL을 쓰고 있다면"으로 수업용을 새로 만들기)
sudo apt update && sudo apt install -y curl unzip
```

### 4-2. 설치

Windows(WSL)·macOS 공통:

```bash
curl -fsSL https://cli.kiro.dev/install | bash
```

설치가 끝나면 **탭을 하나 새로 열어** 확인합니다.  
창을 통째로 닫으면 다른 탭의 JupyterLab과 내려받기도 꺼집니다.

```bash
kiro-cli --version
```

`command not found`가 나오면 경로를 추가합니다(설치 위치는 `~/.local/bin`).

```bash
# Windows(WSL, 터미널 가이드대로 zsh로 바꾼 경우)
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc && source ~/.zshrc
# macOS(zsh)
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc && source ~/.zshrc
```

> `kiro`는 IDE를 여는 명령이고, CLI는 **`kiro-cli`** 입니다.  
> 헷갈리지 마세요.

### 4-3. 로그인

```bash
kiro-cli login
```

1. 로그인 방법 목록에서 **Use with Your Organization**을 고릅니다.
2. Start URL `https://ssoins-7223119e98b6d24a.us-east-1.portal.amazonaws.com`, Region `us-east-1`을 입력합니다.
3. 브라우저가 열리면 2단계 계정으로 로그인하고 **액세스 허용**을 누릅니다.
   - **브라우저가 안 열리면**(WSL에서 흔함) 화면에 나온 **URL과 1회용 코드**를 Windows 브라우저에 직접 열어 코드를 입력합니다.
   - 처음부터 코드 방식으로 하려면:

```bash
kiro-cli login --use-device-flow
```

한 줄로 값을 넘기는 방법도 있습니다.

```bash
kiro-cli login --license pro --identity-provider https://ssoins-7223119e98b6d24a.us-east-1.portal.amazonaws.com --region us-east-1
```

## 5. 동작 확인

```bash
kiro-cli whoami
# "Logged in with IAM Identity Center (https://ssoins-7223119e98b6d24a.us-east-1.portal.amazonaws.com)" 비슷한 문구가 나오면 성공

kiro-cli chat --no-interactive "안녕하세요. 한 문장으로 자기소개 해줘"
```

IDE는 채팅 창에 "안녕하세요"를 보내 답이 오면 성공입니다.

| 확인 | 명령 / 방법 |
|---|---|
| CLI 버전 | `kiro-cli --version` |
| CLI 로그인 상태 | `kiro-cli whoami` |
| CLI 대화 시작 | `kiro-cli` (또는 `kiro-cli chat`) |
| CLI 업데이트 | `kiro-cli update` |
| CLI 로그아웃 | `kiro-cli logout` |
| 문제 진단 | `kiro-cli diagnostic` |
| IDE 로그아웃 | 왼쪽 맨 아래 톱니바퀴 위의 **계정 아이콘** → **Sign Out** → 확인 창에서 한 번 더 **Sign Out** |

## 6. Powers와 MCP 연결

수업에서는 이렇게 나눠서 합니다.

| 1일차 | 하는 일 |
|---|---|
| 3교시 | 5단계 동작 확인까지 |
| **4교시** | `aws-knowledge` 하나를 연결합니다(6-2의 첫 줄).<br>Node.js가 없어도 됩니다.<br>`kiro-cli mcp list`에 `aws-knowledge`가 보이면 됩니다 |
| 5교시 | Node.js, `playwright`, Windows의 Kiro IDE 등록(6-1, 6-2의 나머지, 6-3) |

Kiro가 바깥 도구를 쓰게 하는 방법이 두 가지 있습니다.

| 용어 | 뜻 |
|---|---|
| **MCP** (Model Context Protocol) | AI에 외부 도구(AWS 문서, 브라우저, DB 등)를 꽂는 공통 규격.<br>여러 기기를 USB 단자 하나로 꽂는 것과 같음.<br>도구 쪽 프로그램을 "MCP 서버"라고 하고, 하나 등록하면 Kiro가 그 도구를 쓸 수 있음 |
| **Powers** | MCP 연결·사용 지침·작업 요령을 한 묶음으로 만든 **설치형 패키지**.<br>대화 주제에 맞는 Power만 그때그때 불러와서, 도구가 많아도 AI가 헷갈리지 않게 함 |

왜 연결하나요?

- LLM은 배운 때까지의 내용만 알고, 혼자서는 웹페이지를 열어 볼 수 없습니다.
- MCP로 도구를 꽂으면 지금의 문서를 찾아 답하고 화면을 직접 확인합니다.
- Kiro뿐 아니라 Claude, ChatGPT 같은 여러 AI 도구가 함께 쓰는 규격입니다.

더 보기: [MCP 소개 (영어)](https://modelcontextprotocol.io/docs/getting-started/intro)

이 과정에서는 MCP 서버 두 개를 연결합니다.

| 이름 | 하는 일 | 필요한 것 |
|---|---|---|
| `aws-knowledge` | AWS 공식 문서·모범 사례를 찾아 답함 (AWS가 운영하는 원격 서버).<br>4일차에 나오는 AWS 서비스(Lambda, S3)가 무엇인지 물을 때 씁니다 | 없음 (AWS 계정·키 불필요) |
| `playwright` | 브라우저를 열어 웹페이지를 보고 클릭·입력함 (대시보드 화면 확인 등) | **Node.js 20 이상** |

### 6-1. Node.js 설치 (playwright용, 5교시)

**Node.js**는 JavaScript(웹에서 많이 쓰는 프로그래밍 언어)로 만든 프로그램을 내 컴퓨터에서 돌려 주는 프로그램입니다.  
playwright가 JavaScript로 만들어져서 필요합니다.

- `npx`: Node.js에 딸려 오는 도구입니다.
  - 프로그램을 내려받아 바로 실행합니다.
  - 아래 명령에 나옵니다.
- **LTS**: 오래 지원하는 안정된 버전이라는 뜻입니다.

| 어디에 | 설치 |
|---|---|
| macOS | https://nodejs.org 에서 **LTS** 설치 파일(.pkg)을 받아 설치 |
| Windows — IDE용 | https://nodejs.org 에서 **LTS** Windows 설치 파일(.msi)을 받아 설치 |
| Windows — CLI용 (WSL2 터미널) | 아래 명령 |

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node --version     # v20 이상이면 OK
```

![nodejs.org 첫 화면. Get Node.js®를 누르면 내려받기 화면으로 갑니다](img/kiro-07-node-home.jpg)

▲ **빨간 네모**: https://nodejs.org 첫 화면의 **Get Node.js®** 를 누릅니다.  
설치 파일(.pkg, .msi)을 받는 화면으로 갑니다.

![Node.js 내려받기 화면을 Windows에서 연 모습. 맨 아래에 Windows 설치 프로그램 (.msi) 단추가 있습니다](img/crop-kiro-08-node-download.jpg)

▲ **빨간 네모**: 맨 위 칸에 **LTS**가 보이는지 확인하고, 아래쪽의 **Windows 설치 프로그램 (.msi)** 를 눌러 받습니다.  
가운데 검은 상자의 명령은 쓰지 않습니다.

> **Windows는 IDE(Windows)와 CLI(WSL)가 서로 다른 컴퓨터처럼 동작**합니다.  
> 그래서 Node.js와 MCP 설정을 양쪽에 각각 해야 합니다.  
> macOS는 한 번이면 됩니다.

### 6-2. MCP 등록 — Kiro CLI

**먼저 4-3절의 로그인을 마쳐야 합니다.**  
로그인 전에는 `You are not logged in`이라고 나오고 등록되지 않습니다.

Windows는 WSL2(Ubuntu) 터미널, macOS는 터미널에서:

```bash
kiro-cli mcp add --name aws-knowledge --url https://knowledge-mcp.global.api.aws --scope global
kiro-cli mcp add --name playwright --command npx --args "@playwright/mcp@latest" --scope global
```

**Windows(WSL)만**: WSL에서는 브라우저 창을 띄우기 어려우니, playwright를 화면 없이(headless) 실행하도록 등록합니다.

```bash
kiro-cli mcp add --name playwright --command npx --args '["@playwright/mcp@latest","--headless"]' --scope global --force
npx -y playwright install --with-deps chrome       # playwright MCP가 기본으로 쓰는 Chrome과 필요한 라이브러리 설치 (Ubuntu 비밀번호, 2~3분. 멈춘 것처럼 보여도 기다림)
```

> playwright MCP는 **Google Chrome**을 씁니다.  
> macOS와 Windows(Kiro IDE용)에 Chrome이 없으면 설치해 두세요(https://www.google.com/chrome).  
> WSL은 위 명령이 설치합니다.

확인: `kiro-cli`로 대화를 시작한 뒤 `/mcp`를 입력하면 연결된 서버와 도구 목록이 나옵니다.

### 6-3. MCP 등록 — Kiro IDE

> macOS는 6-2에서 등록한 설정(`~/.kiro/settings/mcp.json`)을 IDE도 같이 씁니다.  
> **6-3은 Windows만** 하면 됩니다.

Node.js를 방금 설치했으면 Kiro를 완전히 껐다가 다시 켠 뒤에 합니다(켜 있던 Kiro는 새로 설치한 프로그램을 모릅니다).

1. Kiro IDE에서 `Ctrl + Shift + P` → **Kiro: Open user MCP config (JSON)** 실행
2. 열린 파일 내용을 아래로 바꾸고 저장(`Ctrl + S`):

```json
{
  "mcpServers": {
    "aws-knowledge": {
      "url": "https://knowledge-mcp.global.api.aws"
    },
    "playwright": {
      "command": "npx",
      "args": ["@playwright/mcp@latest"]
    }
  }
}
```

3. 저장하면 자동으로 연결됩니다.
   - 화면 왼쪽 세로줄에서 **유령과 톱니바퀴 모양의 아이콘(Kiro Settings)** 을 눌러 Kiro 패널을 엽니다.

   ![Kiro 패널. 왼쪽 세로줄의 유령 아이콘을 누르면 열립니다](img/kiro-10-panel.jpg)

   ▲ **빨간 네모**: **Kiro Settings** 아이콘입니다.  
   앞으로 'Kiro 패널'은 이 화면을 말합니다.

   누르면 Specs, Agent Hooks, Agent Steering & Skills, MCP Servers가 차례로 보입니다.

   **MCP Servers**에서 두 서버가 모두 연결됐는지 봅니다.

   ![MCP Servers에 서버가 연결된 모습](img/kiro-13-mcp.jpg)

   ▲ **빨간 네모**: `Connected`와 초록색 ✓가 나오면 연결된 것입니다.  
   `playwright`도 이렇게 나와야 합니다.

   `Connection Failed`면 아래 문제 해결 표를 봅니다.
4. 설정에서 "MCP"를 검색해 MCP 지원이 꺼져 있으면 켭니다.

### 6-4. 써 보기

| 서버 | Kiro에게 이렇게 물어보기 |
|---|---|
| aws-knowledge | "S3 버킷에 CSV 파일을 올리는 가장 간단한 방법을 AWS 문서 기준으로 알려줘" |
| (등록할 것 없음) 웹 검색 | "웹에서 검색해서 2026년 산업용 전기요금이 어떻게 바뀌었는지 주소와 함께 알려줘" |
| playwright | "브라우저로 https://kiro.dev 를 열어서 첫 화면 제목을 알려줘" |
| aside (6-6, 선택) | "Aside로 내 Vercel 대시보드를 열어 my-energy-service 프로젝트의 최근 배포 상태를 알려줘" |

도구나 명령을 쓰기 전에 Kiro가 실행해도 되는지 물어봅니다.  
무엇을 하려는지 읽어 보고 **Allow**(허용)를 누릅니다.

![Kiro가 명령을 실행해도 되는지 묻는 화면](img/kiro-12-allow.jpg)

▲ **빨간 네모**: 이번 한 번만 허락하려면 **Allow**를 누릅니다.  
하지 못하게 하려면 **Deny**입니다.

파일을 지우거나 내가 시키지 않은 일을 하려고 하면 Deny를 누르고 다시 말해 줍니다.

### 6-5. Powers 둘러보기 (선택)

- **IDE**
  1. Kiro 패널(왼쪽 세로줄의 **Kiro Settings** 아이콘) 아래쪽의 **Powers**를 눌러 펼칩니다.
  2. **Available**에서 이름을 검색해 고른 뒤 **+ Install**을 누릅니다.
  3. **Try power**로 사용법 안내를 따라 해 봅니다.
  - https://kiro.dev/powers 에서 **Add to Kiro**를 눌러 설치할 수도 있습니다.
- **CLI**: `kiro-cli --v3`로 대화를 시작한 뒤 `/powers`(설치 목록), `/powers install <이름>`(설치).
- 4일차까지 설치할 Power는 없습니다.
  - 4일차에 강사 화면으로 살펴봅니다.
  - 5일차 예제 08에서 우리 공장 데이터로 만든 Power를 설치해 볼 수 있습니다.

### 6-6. 브라우저 MCP 하나 더: Aside (선택)

playwright는 **깨끗한 새 브라우저**를 띄웁니다.  
그래서 로그인이 필요한 사이트(Vercel 대시보드, Gmail 등)는 못 들어갑니다.

**Aside**는 AI 브라우저 앱입니다.  
**내가 로그인해 둔 브라우저**를 Kiro가 그대로 쓰게 해 줍니다.

4일차에 강사가 Vercel 배포 화면을 찍을 때 이것을 썼습니다.

| | playwright MCP | Aside MCP |
|---|---|---|
| 어떤 브라우저 | 매번 새로 뜨는 빈 브라우저 (로그인 없음) | 내가 쓰는 Aside 브라우저 (로그인 그대로) |
| 비용 | 무료 (오픈소스) | 무료 등급: 주 125크레딧.<br>브라우저 에이전트를 많이 쓰면 크레딧 소모 |
| 설치 | Node.js + 6-2 명령 한 줄 | Aside 앱(https://aside.com/download, macOS·Windows) + `aside` 명령 |
| 잘하는 일 | 배포한 **내 사이트** 열어 보기·검사, 같은 확인을 몇 번이고 반복 | 로그인이 필요한 **대시보드 작업**(Vercel 설정, 화면 캡처) |
| 조심할 것 | 로그인 필요한 곳은 못 감 | **내 계정 권한으로 움직임**<br>결제·삭제·권한 변경은 시키지 않기<br>비밀번호·인증 코드는 직접 입력<br>화면 캡처에 개인정보가 찍힘 |

등록 (macOS 터미널. Aside 앱을 설치하고 로그인한 뒤):

```bash
curl -fsSL https://releases.aside.com/install.sh | bash     # aside 명령 설치
kiro-cli mcp add --name aside --command aside --args mcp --scope global
```

**Windows**는 Aside 앱이 Windows에, Kiro CLI가 WSL2에 있어 둘을 이어 줍니다.  
Aside 앱을 설치하고 로그인한 뒤 차례로 합니다.

```bash
# 1. PowerShell에서: aside 명령 설치
irm https://releases.aside.com/install.ps1 -OutFile "$HOME\Downloads\aside-install.ps1"
powershell -ExecutionPolicy Bypass -File "$HOME\Downloads\aside-install.ps1"
```

```bash
# 2. WSL2(Ubuntu) 터미널에서: Ubuntu에서도 aside를 부를 수 있게 잇기
mkdir -p ~/.local/bin
W=$(ls -d /mnt/c/Users/*/AppData/Local/Aside/CLI/current/aside.exe | head -1)
printf '#!/bin/bash\nexec /init "%s" aside.exe "$@"\n' "$W" > ~/.local/bin/aside
chmod +x ~/.local/bin/aside
aside --version      # 숫자가 나오면 된 것
```

이어서 위의 `kiro-cli mcp add --name aside ...` 줄을 WSL2 터미널에서 칩니다.

## 7. 크레딧 아껴 쓰기

Kiro는 질문·작업마다 **크레딧**을 씁니다.  
크레딧이 떨어지면 남은 기간 동안 Kiro를 못 쓸 수 있으니 처음부터 아껴 씁니다.

| 항목 | 이번 과정 계정 |
|---|---|
| 1인당 월 크레딧 | **1,000** (Kiro Pro).<br>Kiro 창 맨 아래 상태 표시줄의 `Kiro Pro 12 / 1000` 같은 숫자가 쓴 양 / 한도입니다.<br>뒤 숫자가 1000이 아니면 [Kiro 계정 문제](stuck-guide.md#kiro-계정-문제)대로 글을 남깁니다 |
| 초기화 날짜 | 매월 1일.<br>12월에 쓴 양은 1월 1일에 0으로 돌아갑니다.<br>남은 크레딧은 다음 달로 넘어가지 않습니다 |
| 다 쓰면 | 다음 달 1일까지 Kiro가 멈춥니다.<br>쓴 양이 800을 넘으면 비싼 모델 대신 **Auto**로 바꿉니다.<br>코드 설명처럼 가벼운 질문은 https://gemini.google.com 에 합니다 |
| 쓸 수 있는 모델 | (수업 때 안내) |

![Kiro IDE 창의 오른쪽 아래 상태 표시줄. Kiro Pro 0 / 1000처럼 쓴 양과 한도가 보입니다](img/kiro-09-credit.jpg)

▲ **빨간 네모**: Kiro 창 맨 아래 오른쪽입니다.  
`Kiro Pro 0 / 1000`에서 앞 숫자가 쓴 양, 뒤 숫자가 한도입니다.

**얼마나 썼는지 보는 법**

IDE와 CLI는 같은 계정의 크레딧을 같이 씁니다.  
어느 쪽에서 봐도 같은 숫자가 나옵니다.

**IDE**: 위 그림의 숫자를 누르면 자세한 창이 뜹니다.

![Kiro IDE의 사용량 창. 53.25 used / 1,000 covered in plan](img/kiro-usage-ide.jpg)

▲ **빨간 네모**: `53.25 used / 1,000 covered in plan` = 1,000 가운데 53.25를 썼습니다.  
`resets on 01/01`은 0으로 돌아가는 날입니다.

채팅 답변 아래의 `Est. Credits Used`는 그 답 하나에 쓴 양입니다.

**CLI**: 터미널에서 `kiro-cli`를 켭니다(Windows는 WSL2 터미널).

1. `Trust this workspace?`가 나오면 실습 폴더인지 보고 **Trust, continue**에서 Enter를 누릅니다.
2. `/usage`를 치고 Enter를 누릅니다.
3. 닫을 때는 `Esc`를 누릅니다.

![Kiro CLI에서 /usage를 친 화면. 53.25 of 1000 covered in plan](img/kiro-usage-cli.jpg)

▲ **빨간 네모**: `53.25 of 1000` = 쓴 양과 한도입니다.  
아래 막대는 쓴 비율(5.3%)입니다.

사용량을 보는 데는 크레딧이 들지 않습니다.

**모델과 노력치(effort) 고르는 법**

모델마다 크레딧이 닳는 속도가 다릅니다.  
기본값(Auto)을 1배로 치면 Sonnet 계열은 1.3배, Opus 계열은 2배 이상입니다(2026-12 Kiro 문서 기준).

**수업과 프로젝트에서는 기본값(Auto)을 씁니다.**

| 상황 | 모델 | 노력치 |
|---|---|---|
| 평소 질문, 코드 설명, 작은 수정 | 기본값(Auto) 또는 가장 가벼운 모델 | 낮음 |
| 여러 파일을 고치는 기능 구현 | 기본값(Auto) | 보통 |
| Specs 설계, 막힌 버그 해결 | 상위 모델 | 높음 (꼭 필요할 때만) |

**크레딧을 아끼는 습관**

- 질문을 구체적으로: "에러 고쳐줘"보다 에러 메시지와 파일을 짚어서(#File) 한 번에 묻기
- 같은 대화를 너무 길게 이어가지 말고, 주제가 바뀌면 새 대화로 시작
- 단순한 일(파일 이름 바꾸기, 패키지 설치)은 직접 터미널에서
- 남은 크레딧을 매일 한 번 확인(IDE는 오른쪽 아래 숫자, CLI는 `/usage`)

---

## 문제 해결

| 증상 | 해결 |
|---|---|
| 비밀번호 설정 메일이 안 옴 | 스팸함 확인 → 그래도 없으면 [Kiro 계정 문제](stuck-guide.md#kiro-계정-문제)대로 글을 남기고 수업을 계속 |
| 메일 링크가 Time Over | 1시간이 지난 것.<br>[Kiro 계정 문제](stuck-guide.md#kiro-계정-문제)대로 새 메일 요청 |
| 포털 로그인 시 비밀번호가 틀림 | 로그인 화면의 **Forgot password** → 안 되면 [Kiro 계정 문제](stuck-guide.md#kiro-계정-문제) |
| (Windows 11) Kiro IDE가 열리지 않고 **"스마트 앱 컨트롤이 이 앱의 일부를 차단했습니다"** 알림이 뜸 | 3단계의 "Windows 11: 설치하기 전에 Smart App Control 확인".<br>끄거나, 켠 채로 Kiro CLI와 브라우저 JupyterLab으로 실습 |
| (Windows) Kiro에게 명령을 시키면 `'uv' 용어가 ... 인식되지 않습니다` | Kiro가 PowerShell에서 실행한 것입니다.<br>3단계의 "Windows: Kiro가 Ubuntu(WSL2)를 쓰게 맞추기" 2번(터미널 기본값) |
| IDE 로그인 화면에 `Authentication session timed out` | 브라우저에서 로그인을 마치기 전에 시간이 지난 것입니다.<br>예전 로그인 탭은 닫고 **Sign in**부터 다시 누릅니다.<br>이메일과 비밀번호를 준비해 두고 몇 분 안에 끝냅니다 |
| IDE에 로그인했는데 곧바로 다시 **Sign in** 화면이 나옴 | **Sign in**부터 한 번 더 합니다.<br>왼쪽 맨 아래 계정 아이콘에 마우스를 올려 `Signed in with AWS IAM Identity Center`가 나오면 된 것입니다 |
| IDE 로그인 중 **Local Host 오류** | 될 때까지 다시 시도.<br>Kiro를 껐다 켜고 다시 로그인, 브라우저를 **시크릿 창**이나 다른 브라우저로 바꿔 보기 |
| 로그인 화면에 "Sign in via IAM Identity Center" 같은 예전 안내와 다른 화면이 나옴 | Kiro 버전에 따라 화면이 다릅니다.<br>**Your organization**을 고르고 Start URL(`https://ssoins-7223119e98b6d24a.us-east-1.portal.amazonaws.com`)을 넣는 것은 같습니다 |
| `kiro-cli: command not found` | 터미널 다시 열기 → 그래도 안 되면 4-2의 경로 추가 |
| WSL에서 설치 중 glibc 관련 오류 | 옛 Ubuntu입니다.<br>`lsb_release -d`가 24.04가 아니면 세팅 가이드의 [수업용 Ubuntu 따로 만들기](setup-guide.md#이미-wsl을-쓰고-있다면-수업용-ubuntu-따로-만들기) |
| CLI 로그인 때 브라우저가 안 열림 | 화면의 URL·코드를 직접 브라우저에 입력, 또는 `kiro-cli login --use-device-flow` |
| MCP를 등록하는데 `You are not logged in` | `kiro-cli login`으로 로그인한 뒤 같은 명령을 다시 칩니다.<br>계정 메일을 아직 못 받았으면 MCP 등록은 나중에 합니다 |
| `Already logged in` 오류 | `kiro-cli logout` 후 다시 `kiro-cli login` |
| 코드 방식 로그인이 안 됨 | 우리 과정 계정은 코드 방식으로 로그인됩니다.<br>코드는 시간이 지나면 못 쓰니 `kiro-cli login --use-device-flow`를 다시 실행해 새 코드로 합니다.<br>그래도 안 되면 Kiro IDE의 채팅으로 실습 |
| `/mcp`에 playwright가 실패로 나옴 | `node --version`이 20 이상인지 확인(Windows는 IDE용·WSL용 각각), WSL은 6-2의 headless 등록과 브라우저 설치 |
| Windows IDE에서 playwright만 실패 (`spawn npx ENOENT` 등) | 먼저 Kiro를 껐다 켭니다.<br>그래도 같으면 6-3 파일의 playwright를 `"command": "cmd", "args": ["/c", "npx", "@playwright/mcp@latest"]`로 바꾸고 저장 |
| IDE에서 MCP 서버가 안 보임 | 설정에서 MCP 지원 켜기, 6-3 파일 저장 확인, Kiro 패널 Output → "Kiro - MCP Logs" 확인 |

