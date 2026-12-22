// 화면에서 넣은 LLM 키를 이 브라우저에만 저장한다(localStorage: 브라우저가 사이트마다 따로 두는 작은 저장 칸).
// GitHub 에도, Vercel 에도, DB 에도 남지 않는다. 질문할 때만 요청 헤더에 담아 API 로 보내고, API 는 쓰고 나서 버린다.
export type LlmKey = { provider: "gemini" | "upstage"; key: string };

const NAME = "llm-key";
const CHANGED = "llm-key-changed";

export function readKeyText(): string {
  try { return localStorage.getItem(NAME) ?? ""; } catch { return ""; }
}

export function parseKey(text: string): LlmKey | null {
  try {
    const v = JSON.parse(text) as LlmKey;
    return v?.key && (v.provider === "gemini" || v.provider === "upstage") ? v : null;
  } catch { return null; }
}

export function saveKey(v: LlmKey | null) {
  if (v) localStorage.setItem(NAME, JSON.stringify(v));
  else localStorage.removeItem(NAME);
  window.dispatchEvent(new Event(CHANGED));
}

// 키가 바뀌면 화면에 알려 준다 (다른 탭에서 바꾼 것도)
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
  return v ? { "x-llm-provider": v.provider, "x-llm-key": v.key } : {};
}
