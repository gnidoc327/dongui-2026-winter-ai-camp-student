"use client";
// 화면 계층: LLM 키 넣는 칸. 키는 이 브라우저에만 저장된다(src/lib/llmKey.ts).
import { useState, useSyncExternalStore } from "react";
import { parseKey, readKeyText, saveKey, watchKey, type LlmKey } from "@/lib/llmKey";

const NAMES = { gemini: "Gemini", upstage: "Upstage" };
const ISSUE = { gemini: "https://aistudio.google.com/apikey", upstage: "https://console.upstage.ai/api-keys" };

export default function KeyPanel() {
  const saved = parseKey(useSyncExternalStore(watchKey, readKeyText, () => ""));
  const [provider, setProvider] = useState<LlmKey["provider"]>("gemini");
  const [key, setKey] = useState("");
  const [error, setError] = useState("");

  if (saved) {
    return (
      <div className="keybox">
        <span>🔑 {NAMES[saved.provider]} 키 사용 중 (끝 네 글자 {saved.key.slice(-4)})</span>
        <button type="button" onClick={() => saveKey(null)}>키 지우기</button>
      </div>
    );
  }

  return (
    <form
      className="keybox"
      onSubmit={(e) => {
        e.preventDefault();
        const k = key.trim();
        // 키는 영문·숫자·기호뿐이다. 한글이나 빈칸이 섞였으면 잘못 복사한 것이다.
        if (!/^[\x21-\x7e]{20,}$/.test(k)) return setError("키 모양이 아닙니다. 처음부터 끝까지 다시 복사하세요.");
        saveKey({ provider, key: k });
        setKey("");
        setError("");
      }}
    >
      <select value={provider} onChange={(e) => setProvider(e.target.value as LlmKey["provider"])} aria-label="LLM 고르기">
        <option value="gemini">Gemini</option>
        <option value="upstage">Upstage</option>
      </select>
      <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="내 API 키 붙여 넣기" aria-label="API 키" />
      <button type="submit">저장</button>
      <p className="muted">
        키는 이 브라우저에만 저장됩니다. 여럿이 쓰는 컴퓨터에서는 다 쓴 뒤 지우세요. <a href={ISSUE[provider]} target="_blank" rel="noreferrer">키 만들기</a>
      </p>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
