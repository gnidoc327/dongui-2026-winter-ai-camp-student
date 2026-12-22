"use client";
// 화면 계층: LLM 과 모델을 고르고 키를 넣는 칸. 키는 이 브라우저에만 저장된다(src/lib/llmKey.ts).
import { useEffect, useState, useSyncExternalStore } from "react";
import { DEFAULT_EFFORT, EFFORTS, MODELS, OLLAMA_URL, parseKey, readKeyText, saveKey, watchKey, type Effort, type Provider } from "@/lib/llmKey";

import type { OllamaModel } from "@/lib/ollama";
import OllamaHelp from "./OllamaHelp";

const NAMES = { gemini: "Gemini", upstage: "Upstage", ollama: "Ollama (내 노트북)" };
const ISSUE = { gemini: "https://aistudio.google.com/apikey", upstage: "https://console.upstage.ai/api-keys" };

// 처음 화면을 가볍게 하려고, Ollama 를 고를 때만 불러온다
const findModels = async (url: string) => (await import("@/lib/ollama")).ollamaModels(url);

export default function KeyPanel() {
  const saved = parseKey(useSyncExternalStore(watchKey, readKeyText, () => ""));
  const [picked, setProvider] = useState<Provider>("gemini");
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [url, setUrl] = useState(OLLAMA_URL);
  const [models, setModels] = useState<OllamaModel[]>([]);
  const [lost, setLost] = useState(false); // 저장해 둔 Ollama 에 연결하지 못했는지
  const provider = saved?.provider ?? picked;

  // 저장해 둔 Ollama 가 있으면 받아 둔 모델 목록을 읽는다
  const savedUrl = saved?.provider === "ollama" ? saved.url : "";
  useEffect(() => {
    if (!savedUrl) return;
    findModels(savedUrl).then((m) => { setModels(m); setLost(false); }).catch(() => setLost(true));
  }, [savedUrl]);

  if (saved) {
    const ids = provider === "ollama" ? models.map((m) => m.id) : MODELS[provider];
    const local = models.find((m) => m.id === saved.model);
    // 노력치는 Gemini 와, Ollama 가운데 '생각'을 지원하는 모델에서만 고른다
    const canThink = provider === "gemini" || (provider === "ollama" && !!local?.thinking);
    return (
      <div className="keybox">
        <span className="using">{provider === "ollama" ? "💻 Ollama 사용 중 (키 없음)" : `🔑 ${NAMES[provider]} 키 사용 중 (끝 네 글자 ${saved.key.slice(-4)})`}</span>
        <button type="button" className="quiet" onClick={() => saveKey(null)}>{provider === "ollama" ? "그만 쓰기" : "키 지우기"}</button>
        <div className="keyrow">
          <select value={saved.model} onChange={(e) => saveKey({ ...saved, model: e.target.value, effort: provider === "ollama" ? "" : saved.effort })} aria-label="모델 고르기">
            {(ids.includes(saved.model) ? ids : [saved.model, ...ids]).map((id) => <option key={id} value={id}>{id}</option>)}
          </select>
          {canThink && (
            <select value={saved.effort} onChange={(e) => saveKey({ ...saved, effort: e.target.value as Effort })} aria-label="노력치 고르기">
              {EFFORTS.map(([v, name]) => <option key={v} value={v}>{name}{!v && DEFAULT_EFFORT[saved.model] && ` (${DEFAULT_EFFORT[saved.model]})`}</option>)}
            </select>
          )}
        </div>
        {provider === "ollama" && <OllamaHelp />}
        {provider === "ollama" && lost && <p className="error">Ollama에 연결하지 못했습니다.</p>}
        {local && !local.tools && <p className="muted">이 모델은 도구를 스스로 부르지 못합니다. 코드가 화면의 기간을 읽어 주고 모델은 답만 씁니다.</p>}
      </div>
    );
  }

  return (
    <form
      className="keybox"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        if (provider === "ollama") {
          // 도구를 부를 수 있는 모델이 있으면 그것부터 쓴다
          const at = url.trim().replace(/\/(v1\/?)?$/, "") || OLLAMA_URL;
          try {
            const found = await findModels(at);
            const m = found.find((x) => x.tools) ?? found[0];
            return m ? saveKey({ provider, key: "", model: m.id, effort: "", url: at }) : setError("받아 둔 모델이 없습니다. 터미널에서 ollama pull qwen3:4b");
          } catch {
            return setError("Ollama에 연결하지 못했습니다. 아래 'Ollama 연결이 안 되나요?'를 눌러 보세요.");
          }
        }
        const k = key.trim();
        // 키는 영문·숫자·기호뿐이다. 한글이나 빈칸이 섞였으면 잘못 복사한 것이다.
        if (!/^[\x21-\x7e]{20,}$/.test(k)) return setError("키 모양이 아닙니다. 처음부터 끝까지 다시 복사하세요.");
        saveKey({ provider, key: k, model: MODELS[provider][0], effort: "", url: "" });
        setKey("");
      }}
    >
      <select value={provider} onChange={(e) => { setProvider(e.target.value as Provider); setError(""); }} aria-label="LLM 고르기">
        {(["gemini", "upstage", "ollama"] as const).map((p) => <option key={p} value={p}>{NAMES[p]}</option>)}
      </select>
      {provider === "ollama" ? (
        <input value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Ollama 주소" />
      ) : (
        <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="내 API 키 붙여 넣기" aria-label="API 키" />
      )}
      <button type="submit">{provider === "ollama" ? "연결" : "저장"}</button>
      <p className="muted">
        {provider === "ollama"
          ? "내 노트북의 모델이라 키가 필요 없습니다. 브라우저가 '로컬 네트워크' 접근을 물으면 허용을 누르세요."
          : <>키는 이 브라우저에만 저장됩니다. 여럿이 쓰는 컴퓨터에서는 다 쓴 뒤 지우세요. <a href={ISSUE[provider]} target="_blank" rel="noreferrer">키 만들기</a></>}
      </p>
      {error && <p className="error">{error}</p>}
      {provider === "ollama" && <OllamaHelp />}
    </form>
  );
}
