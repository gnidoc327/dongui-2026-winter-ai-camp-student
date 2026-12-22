// 내 노트북의 Ollama 를 브라우저에서 바로 부른다. 배포한 사이트에서도 된다.
// 브라우저 ─(질문)→ 내 노트북의 Ollama,  브라우저 ─(도구)→ /api/tools → DB
// Ollama 가 이 사이트를 허용해야 한다 (OLLAMA_ORIGINS). 방법은 화면의 "Ollama 연결이 안 되나요?"에 있다.
import { createOpenAI } from "@ai-sdk/openai";
import type { ChatTransport, UIMessage } from "ai";
import { cleanMessages, runChat, ToolProblem, type Readers } from "./agent";
import type { Period } from "./dates";
import { parseKey, readKeyText } from "./llmKey";

export type OllamaModel = { id: string; tools: boolean; thinking: boolean };

async function call(url: string, path: string, body?: object) {
  const res = await fetch(url + path, { method: body ? "POST" : "GET", body: body && JSON.stringify(body), headers: body && { "content-type": "application/json" } });
  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
  return res.json();
}
const skills = async (url: string, model: string): Promise<string[]> => (await call(url, "/api/show", { model })).capabilities ?? [];

/** 받아 둔 모델 가운데 대화할 수 있는 것 */
export async function ollamaModels(url: string): Promise<OllamaModel[]> {
  const { models } = (await call(url, "/api/tags")) as { models: { name: string }[] };
  const all = await Promise.all(models.map(async ({ name }) => ({ id: name, can: await skills(url, name) })));
  return all.filter((m) => m.can.includes("completion")).map(({ id, can }) => ({ id, tools: can.includes("tools"), thinking: can.includes("thinking") }));
}

const reader = (name: keyof Readers) => async ({ start, end }: Period) => {
  const res = await fetch(`/api/tools?${new URLSearchParams({ name, start, end })}`);
  const data = await res.json().catch(() => ({ error: "도구가 답하지 않았습니다" }));
  if (!res.ok) throw new ToolProblem(data.error);
  return data;
};

/** useChat 이 질문을 보낼 때 /api/chat 대신 부른다 */
export const askOllama: ChatTransport<UIMessage>["sendMessages"] = async ({ messages, body }) => {
  const from = Date.now();
  const saved = parseKey(readKeyText());
  if (saved?.provider !== "ollama") throw new Error("Ollama를 먼저 고르세요");
  const has = await fetch("/api/period").then((r) => (r.ok ? r.json() : null));
  if (!has) throw new Error("DB에서 사용량을 읽지 못했습니다. /check 화면의 DB 칸을 먼저 확인하세요.");
  const can = await skills(saved.url, saved.model).catch(() => {
    throw new Error("Ollama에 연결하지 못했습니다. 위의 'Ollama 연결이 안 되나요?'를 눌러 보세요.");
  });
  return runChat({
    name: "ollama",
    model: createOpenAI({ baseURL: `${saved.url}/v1`, apiKey: "ollama" }).chat(saved.model),
    tools: can.includes("tools"), effort: saved.effort, messages: cleanMessages(messages),
    has, period: (body as { period: Period }).period, read: { usageByEquipment: reader("usageByEquipment"), usageByDay: reader("usageByDay") }, from,
  });
};
