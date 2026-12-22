"use client";
// 화면 계층: 내 노트북의 Ollama 에 연결하는 방법 (누르면 팝업). Ollama 를 골랐을 때만 나온다.
import { Popup } from "./ModelHelp";

export default function OllamaHelp() {
  const site = window.location.origin; // 허용할 사이트: 지금 이 화면의 주소
  const drop = "/etc/systemd/system/ollama.service.d";
  return (
    <div className="helplinks">
      <Popup open="Ollama 연결이 안 되나요?" title="내 노트북의 Ollama 연결하기">
        <p>이 화면(브라우저)이 내 노트북의 Ollama를 직접 부릅니다. Ollama는 처음에는 <code>localhost</code> 화면만 받아 주므로, 배포한 사이트에서 쓰려면 이 사이트를 한 번 허용해야 합니다.</p>
        <ol>
          <li><b>Ollama가 켜져 있는지</b> 봅니다. 주소창에 <a href="http://localhost:11434" target="_blank" rel="noreferrer">http://localhost:11434</a>를 열어 &quot;Ollama is running&quot;이 나오면 됩니다.</li>
          <li><b>이 사이트를 허용합니다.</b> 내 환경에 맞는 것 하나만 합니다.
            <p>WSL(Ubuntu) 터미널. 여러 줄을 한꺼번에 붙여 넣습니다</p>
            <pre>{`sudo mkdir -p ${drop}\necho -e '[Service]\\nEnvironment="OLLAMA_ORIGINS=${site}"' | sudo tee ${drop}/origins.conf\nsudo systemctl daemon-reload\nsudo systemctl restart ollama`}</pre>
            <p>macOS 터미널. 그다음 메뉴 막대의 Ollama를 끄고 다시 켭니다</p>
            <pre>{`launchctl setenv OLLAMA_ORIGINS "${site}"`}</pre>
            <p>Windows용 Ollama 앱. PowerShell에 넣고, 작업 표시줄의 Ollama를 끄고 다시 켭니다</p>
            <pre>{`setx OLLAMA_ORIGINS "${site}"`}</pre>
          </li>
          <li><b>브라우저 허용.</b> 크롬이 로컬 네트워크(이 기기) 접근을 물으면 <b>허용</b>을 누릅니다. 이미 차단했다면 주소창 왼쪽의 아이콘을 눌러 허용으로 바꾸고 새로 고침합니다.</li>
        </ol>
        <p className="muted">크롬이나 엣지에서 쓰세요. 허용할 주소에 *(모든 사이트)를 넣지 마세요. 아무 사이트나 내 Ollama를 쓸 수 있게 됩니다.</p>
      </Popup>
    </div>
  );
}
