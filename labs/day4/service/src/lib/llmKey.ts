// 화면에서 고른 LLM 과 키를 이 브라우저에만 저장한다(localStorage: 브라우저가 사이트마다 따로 두는 작은 저장 칸).
// GitHub 에도, Vercel 에도, DB 에도 남지 않는다. 질문할 때만 요청 헤더에 담아 API 로 보내고, API 는 쓰고 나서 버린다.
export type Provider = "gemini" | "upstage" | "ollama";
export type Effort = "" | "low" | "medium" | "high"; // 노력치: 답하기 전에 얼마나 깊이 생각할지. 빈 값은 보내지 않는다는 뜻이고, 모델마다 정해진 기본값이 쓰인다
export type LlmKey = { provider: Provider; key: string; model: string; effort: Effort; url: string }; // Ollama 는 key 가 빈 값, url 은 Ollama 에서만 쓴다
export const OLLAMA_URL = "http://localhost:11434"; // Ollama 가 처음부터 쓰는 주소

// 고를 수 있는 모델. 맨 앞이 기본값이다. Ollama 는 내 노트북에 받아 둔 것을 물어본다(src/lib/ollama.ts).
export const MODELS = {
  gemini: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash"],
  upstage: ["solar-mini-4-5", "solar-pro-4"],
};
export const EFFORTS: [Effort, string][] = [["", "노력치: 기본"], ["low", "노력치: 낮음"], ["medium", "노력치: 보통"], ["high", "노력치: 높음"]];

// 노력치를 보내지 않았을 때 모델이 쓰는 값 (2026-12-22, https://ai.google.dev/gemini-api/docs/thinking). '최소'는 '낮음'보다 낮다.
export const DEFAULT_EFFORT: Record<string, string> = {
  "gemini-3.5-flash-lite": "최소", "gemini-3.1-flash-lite": "최소", "gemini-3.6-flash": "보통", "gemini-3.8-flash": "보통",
};

const NAME = "llm-key";
const CHANGED = "llm-key-changed";

export function readKeyText(): string {
  try { return localStorage.getItem(NAME) ?? ""; } catch { return ""; }
}

/** 연결 테스트의 결과. slow = 되기는 하는데 느림 */
export type TestResult = { ok: boolean; slow?: boolean; text: string };

/** 저장해 둔 것 전부. LLM 마다 따로 기억해서, 바꿔도 키를 다시 넣지 않는다. now = 지금 쓰는 LLM */
export type Saved = { now: Provider } & Partial<Record<Provider, LlmKey>>;

export function parseSaved(text: string): Saved {
  try {
    const v = JSON.parse(text) as Partial<Saved> & Partial<LlmKey>;
    // 예전에는 하나만 저장했다. 그때 넣은 키도 그대로 쓴다
    if (v?.provider) return { now: v.provider, [v.provider]: { effort: "", url: OLLAMA_URL, ...v } };
    return v?.now ? (v as Saved) : { now: "gemini" };
  } catch { return { now: "gemini" }; }
}

/** 지금 쓰는 LLM. 키(Ollama 는 모델)를 아직 정하지 않았으면 null */
export function parseKey(text: string): LlmKey | null {
  const all = parseSaved(text), v = all[all.now];
  return v && (v.key || (all.now === "ollama" && v.model)) ? v : null;
}

function write(all: Saved) {
  localStorage.setItem(NAME, JSON.stringify(all));
  window.dispatchEvent(new Event(CHANGED));
}
export const saveKey = (v: LlmKey) => write({ ...parseSaved(readKeyText()), now: v.provider, [v.provider]: v });
export const switchTo = (now: Provider) => write({ ...parseSaved(readKeyText()), now });
export const forgetKey = (p: Provider) => write({ ...parseSaved(readKeyText()), [p]: undefined });

// 고른 것이 바뀌면 화면에 알려 준다 (다른 탭에서 바꾼 것도)
export function watchKey(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// 요청에 붙일 헤더. 주소(URL)에 넣으면 기록에 남기 쉬워서 헤더로 보낸다.
export function keyHeaders(): Record<string, string> {
  const v = parseKey(readKeyText());
  if (!v) return {};
  return {
    "x-llm-provider": v.provider,
    "x-llm-model": v.model,
    ...(v.key && { "x-llm-key": v.key }),
    ...(v.effort && { "x-llm-effort": v.effort }),
  };
}
