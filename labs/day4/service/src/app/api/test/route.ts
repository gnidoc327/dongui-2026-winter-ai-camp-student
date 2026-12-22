// API 계층: POST /api/test  — 고른 모델을 짧게 한 번 불러 본다. "안 되는 것"과 "느린 것"을 가르려고 만든 것.
import { generateText } from "ai";
import { llmHint } from "@/lib/agent";
import { pickModel } from "@/lib/llm";
import type { TestResult } from "@/lib/llmKey";

const WAIT = 20_000;

export async function POST(request: Request) {
  const reply = (r: TestResult) => Response.json(r);
  const picked = pickModel(request);
  if ("error" in picked) return reply({ ok: false, text: picked.error ?? "키가 없습니다" });
  const from = Date.now();
  try {
    await generateText({ model: picked.model, prompt: "'확인'이라고만 답하세요.", maxOutputTokens: 64, maxRetries: 0, abortSignal: AbortSignal.timeout(WAIT) });
    const sec = (Date.now() - from) / 1000, slow = sec > 8;
    return reply({ ok: true, slow, text: `${sec.toFixed(1)}초 만에 답했습니다.` + (slow ? " 키와 연결은 정상이고 모델이 느린 것입니다. 가벼운 모델로 바꾸면 빨라집니다." : "") });
  } catch (e) {
    if (Date.now() - from >= WAIT - 100) {
      return reply({ ok: false, text: `${WAIT / 1000}초 동안 답이 없습니다. ${await keyWorks(request) ? "키와 연결은 정상입니다. 이 모델의 서버가 붐비는 것이니 다른 모델로 바꿔 보세요." : "LLM 회사의 서버가 붐비거나 멈춘 것입니다. 다른 모델로 바꾸거나 잠시 뒤 다시 해 보세요."}` });
    }
    return reply({ ok: false, text: llmHint(`${(e as { statusCode?: number }).statusCode ?? ""} ${e instanceof Error ? e.message : e}`) });
  }
}

/** 모델은 부르지 않고 모델 목록만 받아 본다. 되면 키와 연결은 정상이라는 뜻 (Gemini 만) */
async function keyWorks(request: Request) {
  if (request.headers.get("x-llm-provider") !== "gemini") return false;
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", {
    headers: { "x-goog-api-key": request.headers.get("x-llm-key") ?? "" }, signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  return res?.ok ?? false;
}
