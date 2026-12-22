"use client";
// 화면 계층: LLM 과 모델을 고르고 키를 넣는 칸. 키는 LLM 마다 따로, 이 브라우저에만 저장된다(src/lib/llmKey.ts).
import { useEffect, useState, useSyncExternalStore } from "react";
import { DEFAULT_EFFORT, EFFORTS, forgetKey, MODELS, OLLAMA_URL, parseKey, parseSaved, readKeyText, saveKey, switchTo, watchKey, type Effort, type LlmKey, type Provider } from "@/lib/llmKey";
import type { OllamaModel } from "@/lib/ollama";
import ModelTest from "./ModelTest";
import OllamaHelp from "./OllamaHelp";

const NAMES: Record<Provider, string> = { gemini: "Gemini", upstage: "Upstage", ollama: "Ollama" };
const ISSUE = { gemini: "https://aistudio.google.com/apikey", upstage: "https://console.upstage.ai/api-keys" };

// 처음 화면을 가볍게 하려고, Ollama 를 고를 때만 불러온다
const findModels = async (url: string) => (await import("@/lib/ollama")).ollamaModels(url);

export default function KeyPanel() {
  const text = useSyncExternalStore(watchKey, readKeyText, () => "");
  const all = parseSaved(text), llm = parseKey(text);
  const ready = (p: Provider) => !!(all[p]?.key || (p === "ollama" && all[p]?.model));
  return (
    <div className="keybox">
      <div className="tabs" role="group" aria-label="LLM 고르기">
        {(Object.keys(NAMES) as Provider[]).map((p) => (
          <button key={p} type="button" aria-pressed={p === all.now} onClick={() => switchTo(p)}>
            {NAMES[p]}{ready(p) && <span aria-label="준비됨"> ✓</span>}
          </button>
        ))}
      </div>
      {llm ? <Using key={all.now} llm={llm} /> : <Setup key={all.now} provider={all.now} />}
    </div>
  );
}

/** 키를 넣은(연결한) 뒤: 모델과 노력치 고르기, 연결 테스트 */
function Using({ llm }: { llm: LlmKey }) {
  const { provider } = llm;
  const [models, setModels] = useState<OllamaModel[]>([]); // 내 노트북에 받아 둔 모델
  const [lost, setLost] = useState(false);
  useEffect(() => {
    if (provider === "ollama") findModels(llm.url).then((m) => { setModels(m); setLost(false); }).catch(() => setLost(true));
  }, [provider, llm.url]);

  const ids = provider === "ollama" ? models.map((m) => m.id) : MODELS[provider];
  const local = models.find((m) => m.id === llm.model);
  // 노력치는 Gemini 와, Ollama 가운데 '생각'을 지원하는 모델에서만 고른다
  const canThink = provider === "gemini" || (provider === "ollama" && !!local?.thinking);
  return (
    <>
      <div className="keyrow">
        <select value={llm.model} onChange={(e) => saveKey({ ...llm, model: e.target.value, effort: provider === "ollama" ? "" : llm.effort })} aria-label="모델 고르기">
          {(ids.includes(llm.model) ? ids : [llm.model, ...ids]).map((id) => <option key={id} value={id}>{id}</option>)}
        </select>
        {canThink && (
          <select value={llm.effort} onChange={(e) => saveKey({ ...llm, effort: e.target.value as Effort })} aria-label="노력치 고르기">
            {EFFORTS.map(([v, name]) => <option key={v} value={v}>{name}{!v && DEFAULT_EFFORT[llm.model] && ` (${DEFAULT_EFFORT[llm.model]})`}</option>)}
          </select>
        )}
      </div>
      <span className="using muted">{provider === "ollama" ? "내 노트북에서 돌아갑니다 (키 없음)" : `내 키 사용 중 (끝 네 글자 ${llm.key.slice(-4)})`}</span>
      <button type="button" className="quiet" onClick={() => forgetKey(provider)}>{provider === "ollama" ? "연결 끊기" : "키 지우기"}</button>
      <ModelTest key={llm.model} llm={llm} />
      {lost && <p className="error">Ollama에 연결하지 못했습니다.</p>}
      {provider === "ollama" && <OllamaHelp />}
      {local && !local.tools && <p className="muted">이 모델은 도구를 스스로 부르지 못합니다. 코드가 화면의 기간을 읽어 주고 모델은 답만 씁니다. 그 기간 밖을 물으면 숫자를 지어낼 수 있습니다.</p>}
    </>
  );
}

/** 처음 한 번: 키 넣기 또는 Ollama 연결하기 */
function Setup({ provider }: { provider: Provider }) {
  const [value, setValue] = useState(provider === "ollama" ? OLLAMA_URL : "");
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    if (provider !== "ollama") {
      const key = value.trim();
      // 키는 영문·숫자·기호뿐이다. 한글이나 빈칸이 섞였으면 잘못 복사한 것이다.
      if (!/^[\x21-\x7e]{20,}$/.test(key)) return setError("키 모양이 아닙니다. 처음부터 끝까지 다시 복사하세요.");
      return saveKey({ provider, key, model: MODELS[provider][0], effort: "", url: "" });
    }
    const url = value.trim().replace(/\/(v1\/?)?$/, "") || OLLAMA_URL;
    try {
      const found = await findModels(url);
      const m = found.find((x) => x.tools) ?? found[0]; // 도구를 부를 수 있는 모델이 있으면 그것부터 쓴다
      if (!m) return setError("받아 둔 모델이 없습니다. 터미널에서 ollama pull qwen3:4b");
      saveKey({ provider, key: "", model: m.id, effort: "", url });
    } catch {
      setError("Ollama에 연결하지 못했습니다. 아래 'Ollama 연결이 안 되나요?'를 눌러 보세요.");
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <div className="keyrow">
        {provider === "ollama"
          ? <input value={value} onChange={(e) => setValue(e.target.value)} aria-label="Ollama 주소" />
          : <input type="password" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} placeholder={`내 ${NAMES[provider]} API 키 붙여 넣기`} aria-label="API 키" />}
        <button type="submit">{provider === "ollama" ? "연결" : "저장"}</button>
      </div>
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
