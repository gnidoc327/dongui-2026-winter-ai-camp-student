// LLM 고르기. 챗봇(/api/chat)과 검사(/api/check)가 같이 쓴다.
// 키는 코드에도 환경변수에도 두지 않는다. 쓰는 사람이 화면에서 넣은 키가 요청 헤더로 오고, 여기서 쓰고 나면 버린다.
// 키를 console.log 로 찍거나 DB 에 저장하지 않는다.
import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";

export function pickModel(request: Request) {
  const key = request.headers.get("x-llm-key")?.trim();
  if (key) {
    if (request.headers.get("x-llm-provider") === "upstage") {
      const upstage = createOpenAI({ baseURL: "https://api.upstage.ai/v1", apiKey: key });
      return { name: "upstage", model: upstage.chat(process.env.UPSTAGE_MODEL ?? "solar-mini-4-5") };
    }
    const google = createGoogleGenerativeAI({ apiKey: key });
    return { name: "gemini", model: google(process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite") };
  }
  if (process.env.LLM_PROVIDER?.toLowerCase() === "ollama" && !process.env.VERCEL) {
    // 화면에 키가 없으면 내 노트북의 Ollama 를 쓴다. Vercel 에서는 내 노트북을 부를 수 없다.
    const ollama = createOpenAI({ baseURL: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1", apiKey: "ollama" });
    return { name: "ollama", model: ollama.chat(process.env.OLLAMA_MODEL ?? "gemma3:4b") };
  }
  return { error: "API 키가 없습니다. 챗봇 위의 칸에 내 Gemini 키를 넣고 저장하세요." };
}

// LLM 이 돌려준 오류를 고칠 수 있는 말로 바꾼다
export function llmHint(msg: string): string {
  if (/401|403|API key|unauthorized|permission|invalid.*key/i.test(msg)) return "키가 틀렸거나 지워진 키입니다. 화면에서 '키 지우기'를 누르고 다시 넣으세요";
  if (/429|quota|rate|exhausted/i.test(msg)) return "무료 한도를 넘었습니다. 1분 뒤 다시. 하루 한도면 한국 시각 오후 5시 뒤에 다시";
  if (/ECONNREFUSED|fetch failed|Cannot connect/i.test(msg)) return "LLM에 연결하지 못했습니다. Ollama 를 쓴다면 켜져 있는지 보세요 (ollama serve)";
  return "모델 이름(GEMINI_MODEL·UPSTAGE_MODEL)이 맞는지 확인하세요";
}
