// LLM 고르기. 챗봇(/api/chat)과 검사(/api/check)가 같이 쓴다.
// 키는 코드에도 환경변수에도 두지 않는다. 쓰는 사람이 화면에서 넣은 키가 요청 헤더로 오고, 여기서 쓰고 나면 버린다.
// 키를 console.log 로 찍거나 DB 에 저장하지 않는다.
import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";

const OLLAMA_V1 = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1";
const OLLAMA = OLLAMA_V1.replace(/\/v1\/?$/, "");

// 모델 이름은 화면에서 온 값이다. 이름에 쓰는 글자만 받는다.
const modelId = (request: Request) => request.headers.get("x-llm-model")?.match(/^[\w.:/-]{1,80}$/)?.[0];

export function pickModel(request: Request) {
  const provider = request.headers.get("x-llm-provider");
  const key = request.headers.get("x-llm-key")?.trim();
  if (key && provider === "upstage") {
    const id = modelId(request) ?? "solar-mini-4-5";
    return { name: "upstage", id, model: createOpenAI({ baseURL: "https://api.upstage.ai/v1", apiKey: key }).chat(id) };
  }
  if (key && provider === "gemini") {
    const id = modelId(request) ?? "gemini-3.5-flash-lite";
    return { name: "gemini", id, model: createGoogleGenerativeAI({ apiKey: key })(id) };
  }
  // Ollama: 화면에서 고르면 챗봇은 브라우저가 직접 부른다(src/lib/ollama.ts). 여기로 오는 것은 배포 검사와, 아무것도 고르지 않았는데 .env.local 이 ollama 일 때
  if (provider === "ollama" || process.env.LLM_PROVIDER?.toLowerCase() === "ollama") {
    if (process.env.VERCEL) {
      if (provider === "ollama") return { error: "배포한 서버에서는 내 노트북의 Ollama가 보이지 않습니다. Ollama는 챗봇에서 쓰고, 이 검사는 Gemini 키로 하세요." };
    } else {
      const id = modelId(request) ?? process.env.OLLAMA_MODEL ?? "gemma3:4b";
      return { name: "ollama", id, model: createOpenAI({ baseURL: OLLAMA_V1, apiKey: "ollama" }).chat(id) };
    }
  }
  return { error: "API 키가 없습니다. 챗봇 위의 칸에 내 Gemini 키를 넣고 저장하세요." };
}

async function ollama(path: string, body?: object) {
  const res = await fetch(OLLAMA + path, { method: body ? "POST" : "GET", body: body && JSON.stringify(body), signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
  return res.json();
}

/** 모델이 도구를 부를 줄 아는지. Gemini·Upstage 는 된다. Ollama 는 모델마다 다르다 (gemma3 는 안 되고 qwen3 는 된다) */
export async function canUseTools(name: string, id: string): Promise<boolean> {
  if (name !== "ollama") return true;
  try {
    return (await ollama("/api/show", { model: id })).capabilities?.includes("tools") ?? false;
  } catch {
    return false;
  }
}
