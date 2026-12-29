# 터미널 설정 (zsh · Oh My Zsh · Homebrew · 플러그인)

1일차 2교시에 모두 진행합니다.  
Windows는 WSL2(Ubuntu) 설치가 끝난 뒤 WSL2(Ubuntu) 터미널에서, macOS는 터미널에서 합니다.

Windows와 macOS가 **같은 순서, 거의 같은 명령**으로 진행됩니다.  
다른 부분만 따로 표시했습니다.

> **이 가이드를 개발환경 세팅 2단계(uv 설치)보다 먼저 하세요.**  
> Oh My Zsh가 `~/.zshrc` 파일(zsh 설정 파일)을 새로 만들기 때문입니다.
>
> 먼저 설치한 프로그램의 경로 설정이 사라질 수 있습니다.  
> 경로 설정은 터미널이 프로그램을 찾는 위치 목록입니다.

| 순서 | 내용 | 걸리는 시간 |
|---|---|---|
| 0 | 준비: 터미널 앱, 기본 도구, **큰 파일 내려받기 걸어 두기** | Windows 5 ~ 10분<br>macOS 10 ~ 30분(개발 도구를 처음 받을 때) |
| 1 | zsh | 1~3분 |
| 2 | Oh My Zsh | 2분 |
| 3 | Homebrew | 5~15분 |
| 4 | 테마: powerlevel10k + 폰트 | 10분 |
| 5 | 플러그인 | 5분 |

## 터미널이 뭔가요?

**터미널**은 글자로 명령을 쳐서 컴퓨터에 일을 시키는 창입니다.  
마우스로 누르는 대신 `brew install wget`처럼 한 줄을 치고 Enter를 누릅니다.

이 과정의 설치와 실행은 모두 터미널에서 합니다.

- **셸**(shell)은 그 창 안에서 명령을 받아 실행해 주는 프로그램입니다.
  - bash와 zsh가 셸입니다.
  - 이 과정은 zsh로 맞춥니다.
- **프롬프트**는 명령을 기다리는 줄 맨 앞에 나오는 표시입니다(`➜  ~` 같은 것).  
  2일차에 배우는 LLM의 프롬프트와는 다른 말입니다.
- **`sudo`** 는 "이 명령을 관리자 권한으로 실행하라"는 말입니다.  
  프로그램 설치는 컴퓨터를 바꾸는 일이라 비밀번호로 한 번 더 확인합니다.
- **패키지 관리자**는 이름만 치면 프로그램을 내려받아 설치해 주는 도구입니다.
  - 터미널에서 쓰는 앱스토어와 같습니다.
  - Ubuntu에 처음부터 있는 것이 `apt`이고, 이 가이드에서 설치하는 것이 Homebrew(`brew`)입니다.
- **`curl … 주소`** 로 시작하는 설치 명령은 인터넷에서 설치 스크립트(명령을 모아 둔 파일)를 받아 바로 실행합니다.  
  편하지만 받은 것을 그대로 실행하므로, 이 가이드나 공식 사이트에 적힌 것만 씁니다.

왜 꾸미나요?

5일 내내 명령을 칩니다.  
아래 세 가지가 되면 오타로 막히는 일이 줄어듭니다.

- 지금 어느 폴더에 있는지 보입니다(테마).
- 전에 친 명령을 추천받습니다(`zsh-autosuggestions`).
- 없는 명령이 빨갛게 보입니다(`zsh-syntax-highlighting`).

Oh My Zsh는 이런 테마와 플러그인을 쉽게 켜게 해 주는 도구입니다.  
Homebrew는 프로그램을 한 줄로 설치하게 해 주는 도구입니다.

2교시에는 **3번(Homebrew)까지** 되면 충분합니다(`brew --version`에 버전이 나오면 됨).  
테마와 플러그인(4·5번)은 보기 좋고 편하게 꾸미는 것입니다.  
내려받기를 기다리는 동안 심심하면 해 보세요. 안 해도 실습에 지장이 없습니다.

---

## 0. 준비

### 터미널 앱

| Windows | macOS |
|---|---|
| **Windows Terminal** (Windows 11은 기본 설치, Windows 10은 Microsoft Store에서 설치). 탭 옆 `∨` 를 눌러 **Ubuntu-24.04**(수업용)를 엽니다 | 기본 **터미널** 앱. 원하면 **iTerm2** (https://iterm2.com/downloads.html) |

### 기본 도구

**Windows (WSL2 터미널)** — git, curl, 컴파일 도구를 설치합니다.

> ⚠️ `[sudo] password for 내이름:`이 나오면 **WSL 설치 때(Ubuntu 첫 실행) 정한 비밀번호**를 칩니다.  
> Windows 로그인 비밀번호·PIN이 아닙니다.
>
> 쳐도 화면에 안 보이는 게 정상입니다.
>
> 이 가이드와 세팅 가이드에서 `sudo`를 여러 번 씁니다.  
> 잊었다면 [세팅 가이드](setup-guide.md)의 "Windows에서 자주 생기는 문제 → sudo 비밀번호를 잊음"을 보고 다시 정하세요.
>
> macOS는 맥 **로그인 비밀번호**를 묻습니다.

```bash
sudo apt update && sudo apt install -y git curl unzip zstd build-essential procps file
```

**macOS (터미널)** — git을 설치합니다.  
창이 뜨면 **설치**를 누르고, "이미 설치되어 있다"고 나오면 넘어갑니다.

```bash
xcode-select --install
```

처음이면 Apple 개발 도구(1GB 이상)를 내려받아 **10~30분** 걸립니다.  
3번 Homebrew도 이 도구가 필요하니 끝날 때까지 기다립니다.

**기다리는 동안** 두 가지를 합니다.

1. https://ollama.com/download 에서 **Download manually**를 눌러 Ollama 앱을 설치하고 한 번 실행합니다.
2. 터미널에서 `ollama pull bge-m3`를 쳐 둡니다.

### 큰 파일 내려받기 걸어 두기

5일 동안 쓸 AI 모델과 그것을 돌리는 프로그램(Ollama)을 합쳐 6GB쯤입니다.  
여러 명이 같이 받으면 오래 걸리므로 **다른 설치보다 먼저 걸어 둡니다.**

Windows(WSL2 터미널)와 macOS가 같은 명령입니다.

```bash
cd ~
git clone https://github.com/gnidoc327/dongui-2026-winter-ai-camp-student.git
cd dongui-2026-winter-ai-camp-student/labs
bash download.sh
```

1. 비밀번호를 물으면 칩니다(Ollama를 설치할 때 한 번).
2. `받는 중`이 나오면 **이 창은 그대로 두고**, 터미널 탭을 새로 열어 아래 1번(zsh)부터 이어서 합니다.  
   Windows는 탭 옆 `∨` → **Ubuntu-24.04**입니다.
3. 받는 동안 노트북 덮개를 닫거나 절전이 되면 멈춥니다.
   - 점심시간에도 **충전기를 꽂고 덮개를 열어 둡니다.**
   - 절전은 이렇게 끕니다.
   - Windows: 설정 → 시스템 → 전원에서 절전 모드로 전환을 **안 함**으로
   - macOS: 터미널 탭을 하나 더 열어 `caffeinate`를 쳐 둡니다(끄려면 `Ctrl + C`)
4. 끊겼으면 같은 명령을 다시 칩니다.  
   받던 데서 이어집니다.
5. **너무 느리면** 강사가 USB를 나눠 줍니다.

   - `Ctrl + C`로 멈춥니다.
   - USB의 `dongui-usb` 폴더를 통째로 내 **다운로드** 폴더에 복사합니다.
   - `bash download.sh`를 다시 칩니다.  
     인터넷 대신 복사한 폴더에서 가져옵니다.
   - Docker Desktop 설치 파일도 그 폴더에 있습니다.
   - `✅ 복사함`이 두 줄 나오면 `dongui-usb` 폴더는 Docker까지 설치한 뒤 지워도 됩니다.

`⏳ Docker 이미지`와 `⏳ 화면 패키지`가 남는 것은 정상입니다.  
Docker와 Node.js를 설치한 뒤 5교시에 한 번 더 실행합니다.

## 1. zsh

zsh는 셸(명령을 받아 실행해 주는 프로그램)의 한 종류입니다.  
Ubuntu에 처음 들어 있는 bash와 같은 일을 합니다.

이 과정은 테마와 플러그인을 쓰려고 zsh로 맞춥니다.

| Windows | macOS |
|---|---|
| Ubuntu 기본 셸은 bash라서 설치합니다:<br>`sudo apt install -y zsh` | 이미 기본 셸이 zsh입니다. 확인만 합니다:<br>`echo $SHELL` → `/bin/zsh` |

## 2. Oh My Zsh

zsh 설정·테마·플러그인을 쉽게 관리하는 도구입니다.  
Windows·macOS 같은 명령입니다.

```bash
sh -c "$(curl -fsSL https://raw.githubusercontent.com/ohmyzsh/ohmyzsh/master/tools/install.sh)"
```

- **Windows**: "기본 셸을 zsh로 바꿀까요?"라고 물으면 `Y` → 비밀번호 입력.  
  이제 WSL2(Ubuntu) 터미널을 열면 zsh로 시작합니다.
- 설치가 끝나면 프롬프트 모양이 바뀝니다(`➜  ~`).

## 3. Homebrew

프로그램을 `brew install 이름` 한 줄로 설치하게 해 주는 패키지 관리자입니다.  
macOS뿐 아니라 **WSL(Linux)에서도 같은 명령**으로 씁니다.

오늘은 `autojump`를, 4일차 전에는 GitHub에 로그인하는 도구(`gh`)를 이것으로 설치합니다.

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

중간에 비밀번호를 묻고 Enter를 한 번 더 누르라고 합니다.  
끝나면 **경로 설정**을 `~/.zshrc`에 넣습니다(내 컴퓨터에 맞는 줄 하나만).

| 컴퓨터 | 실행할 명령 |
|---|---|
| Windows (WSL) | `sed -i '1i eval "$(/home/linuxbrew/.linuxbrew/bin/brew shellenv)"' ~/.zshrc` (파일 **맨 앞**에 넣어야 5단계 autojump가 새 창에서도 동작) |
| macOS (M1 이후, Apple 칩) | `echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zshrc` |
| macOS (Intel 칩) | `echo 'eval "$(/usr/local/bin/brew shellenv)"' >> ~/.zshrc` |

적용하고 확인합니다.  
`source ~/.zshrc`는 바뀐 설정 파일을 지금 창에서 다시 읽으라는 명령입니다.

`brew install wget`은 설치가 되는지 보는 연습입니다(`wget`은 파일을 내려받는 작은 도구).

`Do you want to proceed with the installation? [y/n]`이 나오면 `y`를 치고 Enter를 누릅니다.  
함께 필요한 프로그램까지 설치해도 되는지 묻는 말입니다.

```bash
source ~/.zshrc
brew --version
brew install wget
```

> 설치 끝에 화면에 나오는 **Next steps** 안내도 같은 내용입니다.  
> 안내에 다른 경로가 나오면 그 경로를 따르세요.
>
> Windows 노트북 중 ARM 칩(Snapdragon 등)은 Homebrew 지원이 불안정할 수 있습니다.  
> 설치가 안 되면 Homebrew를 건너뛰고 `gh`는 https://github.com/cli/cli#installation 의 방법으로 설치합니다.
>
> 다른 설치도 막히면 [브라우저에서 실습하기](stuck-guide.md#브라우저에서-실습하기-github-codespaces)로 합니다.

## 4. 테마: powerlevel10k

프롬프트에 현재 폴더, git 브랜치, 실행 결과 등을 보기 좋게 보여주는 테마입니다.

### 4-1. 폰트 설치 (먼저)

아이콘과 한글이 깨지지 않으려면 **MesloLGS NF** 폰트가 필요합니다.  
아래 4개를 **모두** 받아 더블클릭해서 설치합니다.

- [MesloLGS NF Regular](https://github.com/romkatv/powerlevel10k-media/raw/master/MesloLGS%20NF%20Regular.ttf)
- [MesloLGS NF Bold](https://github.com/romkatv/powerlevel10k-media/raw/master/MesloLGS%20NF%20Bold.ttf)
- [MesloLGS NF Italic](https://github.com/romkatv/powerlevel10k-media/raw/master/MesloLGS%20NF%20Italic.ttf)
- [MesloLGS NF Bold Italic](https://github.com/romkatv/powerlevel10k-media/raw/master/MesloLGS%20NF%20Bold%20Italic.ttf)

> **Windows**: 폰트는 Ubuntu가 아니라 **Windows에** 설치합니다(브라우저로 받아 더블클릭 → 설치).

설치한 뒤 터미널 글꼴을 **MesloLGS NF**로 바꿉니다.

| 터미널 | 글꼴 바꾸는 곳 |
|---|---|
| Windows Terminal | 설정 → 프로필 **Ubuntu-24.04** → 모양 → 글꼴 |
| macOS 기본 터미널 | 설정 → 프로필 → 텍스트 → 서체 |
| iTerm2 | Settings → Profiles → Text → Font |
| Kiro / VS Code 터미널 | 설정에서 `terminal.integrated.fontFamily` 검색 → `MesloLGS NF` |

### 4-2. 테마 설치

brew로 설치하면 꼬이는 경우가 있어서 git으로 받습니다.

```bash
git clone --depth=1 https://github.com/romkatv/powerlevel10k.git "${ZSH_CUSTOM:-$HOME/.oh-my-zsh/custom}/themes/powerlevel10k"
```

`~/.zshrc`의 `ZSH_THEME` 줄을 바꿉니다(아래 명령이 대신 바꿔 줍니다).

```bash
sed -i.bak 's|^ZSH_THEME=.*|ZSH_THEME="powerlevel10k/powerlevel10k"|' ~/.zshrc
```

터미널을 닫았다 다시 열면 설정 질문이 시작됩니다.  
화면을 보며 마음에 드는 모양을 고르면 됩니다.

나중에 다시 설정하려면 `p10k configure`를 실행합니다.

## 5. 플러그인

| 플러그인 | 하는 일 | 설치 |
|---|---|---|
| `git` | git 명령 줄임말(`gst`, `gco` 등) | 기본 포함 |
| `autojump` | 한 번 갔던 폴더는 `j 키워드`만으로 이동 | brew |
| `zsh-autosuggestions` | 전에 쳤던 명령을 회색으로 추천 (→ 키로 완성) | git |
| `zsh-syntax-highlighting` | 없는 명령은 빨간색, 맞는 명령은 초록색으로 표시 | git |

### 5-1. 설치 (Windows·macOS 공통)

```bash
brew install autojump
git clone https://github.com/zsh-users/zsh-autosuggestions ${ZSH_CUSTOM:-~/.oh-my-zsh/custom}/plugins/zsh-autosuggestions
git clone https://github.com/zsh-users/zsh-syntax-highlighting.git ${ZSH_CUSTOM:-~/.oh-my-zsh/custom}/plugins/zsh-syntax-highlighting
```

`[y/n]`을 물으면 `y`를 치고 Enter를 누릅니다.  
답해야 다음 줄이 이어서 실행됩니다.

### 5-2. 켜기

`~/.zshrc`의 `plugins=(git)` 줄을 바꿉니다.  
아래 명령이 대신 바꿔 줍니다.

```bash
sed -i.bak 's/^plugins=(git)$/plugins=(git autojump zsh-autosuggestions zsh-syntax-highlighting)/' ~/.zshrc
grep '^plugins=' ~/.zshrc     # 네 가지 이름이 나오면 바뀐 것입니다
```

`plugins=(git)`이 그대로 나오거나 아무것도 안 나오면 파일을 열어 아래처럼 직접 고칩니다.  
`zsh-syntax-highlighting`은 **맨 뒤에** 둡니다.

```bash
plugins=(
        git
        autojump
        zsh-autosuggestions
        zsh-syntax-highlighting
)
```

> 파일 편집이 익숙하지 않으면 Kiro로 `~/.zshrc`를 열어 고쳐도 됩니다.  
> 터미널에서는 `vim ~/.zshrc` (`i`를 누르고 고친 뒤, `Esc` → `:wq` → Enter로 저장하고 나가기).

저장한 뒤 적용합니다.

```bash
source ~/.zshrc
```

나중에 쓰는 도구가 늘면 Oh My Zsh에 들어 있는 플러그인을 더 켤 수 있습니다.  
`docker`, `kubectl`, `terraform`처럼 이름만 추가합니다.

플러그인이 너무 많으면 터미널이 느려지니 꼭 필요한 것만 쓰세요.

자동완성이 느려지면 명령 기록(`~/.zsh_history`)을 비우면 빨라집니다.

---

## 다 됐는지 확인

```bash
echo $SHELL        # .../zsh
brew --version     # Homebrew 버전
j --help           # autojump 도움말이 나오면 OK
```

명령을 치는 동안 회색 추천 글자와 초록·빨간색 표시가 보이면 플러그인까지 완료입니다.  
슬라이드로 돌아옵니다.

다음은 [세팅 가이드 2단계](setup-guide.md#2단계-pythonuv과-실습-저장소)(3교시)입니다.

## 문제 해결

| 증상 | 해결 |
|---|---|
| `brew: command not found` | 3단계의 경로 설정(`echo 'eval ...' >> ~/.zshrc`) 후 `source ~/.zshrc` |
| `uv`, `kiro-cli` 를 못 찾음 (먼저 설치한 경우) | `~/.zshrc` 맨 아래에 `export PATH="$HOME/.local/bin:$PATH"` 추가 후 `source ~/.zshrc` |
| 예전 설정이 필요함 | Oh My Zsh 설치 전 파일이 `~/.zshrc.pre-oh-my-zsh`로 남아 있습니다. 필요한 줄을 옮겨 오세요 |
| `p10k` 명령을 못 찾음 | `~/.zshrc`의 `ZSH_THEME` 줄 확인 → 터미널 다시 열기 |
| 아이콘이 네모(□)나 물음표로 보임 | 4-1의 폰트 4개 설치, 터미널 글꼴을 MesloLGS NF로 변경 |
| (Windows) WSL2(Ubuntu) 터미널을 열면 여전히 bash | `chsh -s $(which zsh)` 실행 후 WSL2(Ubuntu) 터미널 다시 열기 |
| (Windows) Homebrew 설치 중 오류 | 0단계의 기본 도구(`build-essential` 등)를 설치했는지 확인 |
