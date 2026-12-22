"use client";
// 화면 계층: LLM 과 모델을 고르고 키를 넣는 칸. 키는 이 브라우저에만 저장된다(src/lib/llmKey.ts).
import { useEffect, useState, useSyncExternalStore } from "react";
import { DEFAULT_EFFORT, EFFORTS, MODELS, parseKey, readKeyText, saveKey, watchKey, type Effort, type Provider } from "@/lib/llmKey";

type OllamaModel = { id: string; tools: boolean; thinking: boolean };
const NAMES = { gemini: "Gemini", upstage: "Upstage", ollama: "Ollama (내 노트북)" };
const ISSUE = { gemini: "https://aistudio.google.com/apikey", upstage: "https://console.upstage.ai/api-keys" };

export default function KeyPanel() {
  const saved = parseKey(useSyncExternalStore(watchKey, readKeyText, () => ""));
  const [picked, setProvider] = useState<Provider>("gemini");
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [ollama, setOllama] = useState<{ models: OllamaModel[]; reason: string }>({ models: [], reason: "Ollama 모델을 찾는 중…" });
  const provider = saved?.provider ?? picked;

  useEffect(() => {
    if (provider !== "ollama") return;
    fetch("/api/models").then((r) => r.json()).then(setOllama).catch(() => setOllama({ models: [], reason: "모델 목록을 읽지 못했습니다." }));
  }, [provider]);

  if (saved) {
    const ids = provider === "ollama" ? ollama.models.map((m) => m.id) : MODELS[provider];
    const local = ollama.models.find((m) => m.id === saved.model);
    // 노력치는 Gemini 와, Ollama 가운데 '생각'을 지원하는 모델에서만 고른다
    const canThink = provider === "gemini" || (provider === "ollama" && !!local?.thinking);
    return (
      <div className="keybox">
        <span>{provider === "ollama" ? "💻 Ollama 사용 중 (키 없음)" : `🔑 ${NAMES[provider]} 키 사용 중 (끝 네 글자 ${saved.key.slice(-4)})`}</span>
        <button type="button" onClick={() => saveKey(null)}>{provider === "ollama" ? "그만 쓰기" : "키 지우기"}</button>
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
        {local && !local.tools && <p className="muted">이 모델은 도구를 스스로 부르지 못합니다. 코드가 화면의 기간을 읽어 주고 모델은 답만 씁니다.</p>}
      </div>
    );
  }

  return (
    <form
      className="keybox"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        if (provider === "ollama") {
          // 도구를 부를 수 있는 모델이 있으면 그것부터 쓴다
          const m = ollama.models.find((x) => x.tools) ?? ollama.models[0];
          return m ? saveKey({ provider, key: "", model: m.id, effort: "" }) : setError(ollama.reason);
        }
        const k = key.trim();
        // 키는 영문·숫자·기호뿐이다. 한글이나 빈칸이 섞였으면 잘못 복사한 것이다.
        if (!/^[\x21-\x7e]{20,}$/.test(k)) return setError("키 모양이 아닙니다. 처음부터 끝까지 다시 복사하세요.");
        saveKey({ provider, key: k, model: MODELS[provider][0], effort: "" });
        setKey("");
      }}
    >
      <select value={provider} onChange={(e) => { setProvider(e.target.value as Provider); setError(""); }} aria-label="LLM 고르기">
        {(["gemini", "upstage", "ollama"] as const).map((p) => <option key={p} value={p}>{NAMES[p]}</option>)}
      </select>
      {provider !== "ollama" && (
        <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="내 API 키 붙여 넣기" aria-label="API 키" />
      )}
      <button type="submit">{provider === "ollama" ? "쓰기" : "저장"}</button>
      <p className="muted">
        {provider === "ollama"
          ? ollama.reason || "내 노트북의 모델이라 키가 필요 없습니다. 모델은 다음 화면에서 고릅니다."
          : <>키는 이 브라우저에만 저장됩니다. 여럿이 쓰는 컴퓨터에서는 다 쓴 뒤 지우세요. <a href={ISSUE[provider]} target="_blank" rel="noreferrer">키 만들기</a></>}
      </p>
      {error && error !== ollama.reason && <p className="error">{error}</p>}
    </form>
  );
}
