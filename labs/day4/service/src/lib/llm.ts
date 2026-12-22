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
  // Ollama: 화면에서 골랐거나, 아무것도 고르지 않았는데 .env.local 이 ollama 일 때
  if (provider === "ollama" || process.env.LLM_PROVIDER?.toLowerCase() === "ollama") {
    if (process.env.VERCEL) {
      if (provider === "ollama") return { error: "Ollama는 내 노트북의 http://localhost:3000 에서만 됩니다. 배포한 사이트에서는 Gemini를 고르세요." };
    } else {
      const id = modelId(request) ?? process.env.OLLAMA_MODEL ?? "gemma3:4b";
      return { name: "ollama", id, model: createOpenAI({ baseURL: OLLAMA_V1, apiKey: "ollama" }).chat(id) };
    }
  }
  return { error: "API 키가 없습니다. 챗봇 위의 칸에 내 Gemini 키를 넣고 저장하세요." };
}

/** 화면에서 고른 노력치를 streamText 에 넣을 모양으로. 고르지 않았으면 모델에 맡긴다 */
export function effortOptions(request: Request) {
  const effort = request.headers.get("x-llm-effort");
  if (effort !== "low" && effort !== "medium" && effort !== "high") return {};
  return {
    reasoning: effort,
    providerOptions: {
      google: { thinkingConfig: { includeThoughts: true } }, // Gemini 가 생각한 내용의 요약도 받는다
      openai: { forceReasoning: true }, // Ollama 도 이 어댑터로 부른다. 모르는 모델 이름이라도 노력치를 빼지 않고 보낸다
    },
  } as const;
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

/** 내 노트북에 받아 둔 Ollama 모델 가운데 대화할 수 있는 것 */
export async function ollamaModels(): Promise<{ id: string; tools: boolean; thinking: boolean }[]> {
  const { models } = (await ollama("/api/tags")) as { models: { name: string }[] };
  const all = await Promise.all(
    models.map(async (m) => {
      const caps: string[] = (await ollama("/api/show", { model: m.name })).capabilities ?? [];
      return { id: m.name, tools: caps.includes("tools"), thinking: caps.includes("thinking"), chat: caps.includes("completion") };
    }),
  );
  return all.filter((m) => m.chat).map(({ id, tools, thinking }) => ({ id, tools, thinking }));
}

// LLM 이 돌려준 오류를 고칠 수 있는 말로 바꾼다
export function llmHint(msg: string): string {
  if (/\b503\b|high demand|overloaded|unavailable/i.test(msg)) return "지금 이 모델을 쓰는 사람이 많아 LLM 회사의 서버가 답하지 못했습니다(503). 잠시 뒤 '다시 묻기'를 누르거나 다른 모델을 고르세요";
  if (/401|403|API key|unauthorized|permission|invalid.*key/i.test(msg)) return "키가 틀렸거나 지워진 키입니다. 화면에서 '키 지우기'를 누르고 다시 넣으세요";
  if (/429|quota|rate.?limit|exhausted/i.test(msg)) return "무료 한도를 넘었습니다. 1분 뒤 다시. 하루 한도면 한국 시각 오후 5시 뒤에 다시";
  if (/ECONNREFUSED|fetch failed|Cannot connect/i.test(msg)) return "LLM에 연결하지 못했습니다. Ollama 를 쓴다면 켜져 있는지 보세요 (ollama serve)";
  if (/not found/i.test(msg)) return "그 이름의 모델이 없습니다. Ollama 라면 ollama pull 로 먼저 받으세요";
  return `LLM이 답하지 못했습니다. 다른 모델을 골라 다시 물어보세요. (받은 오류: ${msg.trim().slice(0, 150)})`;
}
