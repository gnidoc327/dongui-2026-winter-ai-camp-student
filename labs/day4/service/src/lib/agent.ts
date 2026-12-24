// 챗봇의 본체 (Vercel AI SDK). 두 곳에서 같이 쓴다.
//  - Gemini·Upstage: 서버(src/app/api/chat/route.ts)에서 돌린다
//  - Ollama: 브라우저(src/lib/ollama.ts)에서 돌린다. 내 노트북의 Ollama 는 내 브라우저에서만 보이기 때문
// LLM 은 "어느 도구를, 어떤 날짜로" 부를지만 고르고, DB 를 읽는 일은 우리 코드(read)가 한다. LLM 이 SQL 을 쓰게 하지 않는다.
import { convertToModelMessages, createUIMessageStream, isStepCount, isToolUIPart, jsonSchema, smoothStream, streamText, tool, toUIMessageStream, type LanguageModel, type UIMessage, type UIMessageChunk } from "ai";
import type { Period } from "./dates";
import { withTimes } from "./times";

const MAX_MESSAGES = 20;
export const MAX_CHARS = 30_000; // LLM 으로 보내는 대화의 크기 한도
const MAX_STEPS = 6; // 질문 하나에 LLM 을 부르는 횟수의 한도
// LLM 이 멈춘 채로 있으면 끊는다. Vercel 은 5분이 되면 말없이 끊으므로 그 전에. 내 노트북의 모델은 느리니 더 기다린다.
const LIMIT = { cloud: { stepMs: 60_000, totalMs: 180_000 }, ollama: { stepMs: 300_000, totalMs: 900_000 } };

type Reader = (p: Period) => Promise<{ 읽은기간: string; 전체: object; 자료: object[] }>;
export type Readers = { usageByEquipment: Reader; usageByDay: Reader };

/** 도구가 LLM 과 화면에 그대로 보여 줄 오류 */
export class ToolProblem extends Error {}

const inputSchema = jsonSchema<Period>({
  type: "object",
  properties: {
    start: { type: "string", description: "첫날 YYYY-MM-DD" },
    end: { type: "string", description: "마지막 날 YYYY-MM-DD (이날도 들어간다. 하루만 볼 때는 start 와 같게)" },
  },
  required: ["start", "end"],
  additionalProperties: false,
});

const chatTools = (read: Readers) => ({
  usageByEquipment: tool({ description: "기간 안의 설비별 사용량(kWh), 평균 전력(kW), 역률(%). 많이 쓴 설비부터. 달끼리 견주려면 달마다 한 번씩 부른다", inputSchema, execute: read.usageByEquipment }),
  usageByDay: tool({ description: "공장 전체의 날짜별 사용량(kWh)과 그날의 최대 전력(kW). 추세나 평소와 다른 날을 찾을 때. 62일이 넘으면 월별로 묶어 준다", inputSchema, execute: read.usageByDay }),
});

/** 화면에서 고른 노력치를 streamText 에 넣을 모양으로. 고르지 않았으면 모델에 맡긴다 */
function effortOptions(effort: string | null) {
  if (effort !== "low" && effort !== "medium" && effort !== "high") return {};
  return {
    reasoning: effort,
    providerOptions: {
      google: { thinkingConfig: { includeThoughts: true } }, // Gemini 가 생각한 내용의 요약도 받는다
      openai: { forceReasoning: true }, // Ollama 도 이 어댑터로 부른다. 모르는 모델 이름이라도 노력치를 빼지 않고 보낸다
    },
  } as const;
}

// LLM 이 돌려준 오류를 고칠 수 있는 말로 바꾼다
export function llmHint(msg: string): string {
  if (/\b503\b|high demand|overloaded|unavailable/i.test(msg)) return "지금 이 모델을 쓰는 사람이 많아 LLM 회사의 서버가 답하지 못했습니다(503). 잠시 뒤 '다시 묻기'를 누르거나 다른 모델을 고르세요";
  if (/\b40[13]\b|API key|unauthorized|permission|invalid.*key/i.test(msg)) return "키가 틀렸거나 지워진 키입니다. '키 지우기'를 누르고 다시 넣으세요";
  if (/429|quota|rate.?limit|exhausted/i.test(msg)) return "무료 한도를 넘었습니다. 1분 뒤 다시. 하루 한도면 한국 시각 오후 5시 뒤에 다시";
  if (/ECONNREFUSED|fetch failed|Failed to fetch|Cannot connect/i.test(msg)) return "LLM에 연결하지 못했습니다. Ollama 를 쓴다면 켜져 있는지, 이 사이트가 허용되어 있는지 보세요 (챗봇 칸의 'Ollama 연결이 안 되나요?')";
  if (/not found/i.test(msg)) return "그 이름의 모델이 없습니다. Ollama 라면 ollama pull 로 먼저 받으세요";
  return `LLM이 답하지 못했습니다. 다른 모델을 골라 다시 물어보세요. (받은 오류: ${msg.trim().slice(0, 150)})`;
}

const keep = (p: UIMessage["parts"][number]) =>
  p?.type === "text" ? typeof p.text === "string" && p.text.trim() !== ""
  : p?.type === "step-start" || (isToolUIPart(p) && p.state === "output-available");

/** LLM 에 보낼 대화를 고른다 */
export function cleanMessages(all: unknown): UIMessage[] {
  // 화면이 보내는 것은 사용자와 도우미의 말뿐이다. 그 밖의 역할(system)과 모양이 다른 값은 버린다. 밖에서 지시문을 바꿔치기하지 못하게.
  const messages = (Array.isArray(all) ? (all as UIMessage[]) : [])
    .filter((m) => m && typeof m === "object" && (m.role === "user" || m.role === "assistant"))
    // 글과, 끝난 도구 결과만 남긴다. 도구 결과를 빼면 "표로 정리해 줘" 같은 이어지는 질문에 LLM 이 숫자를 지어낸다
    .map((m) => ({ ...m, parts: (Array.isArray(m.parts) ? m.parts : []).filter(keep) }))
    .filter((m) => m.parts.length > 0)
    .slice(-MAX_MESSAGES);
  // 대화가 길어지면 오래된 말부터 뺀다. 마지막 질문은 남기고, 맨 앞은 사용자의 말이 되게 한다.
  while (messages.length > 1 && (JSON.stringify(messages).length > MAX_CHARS || messages[0].role !== "user")) messages.shift();
  return messages;
}

type Ask = {
  name: string; // gemini · upstage · ollama
  model: LanguageModel;
  tools: boolean; // 모델이 도구를 부를 줄 아는지
  effort: string | null;
  messages: UIMessage[]; // cleanMessages 를 거친 것
  has: Period; // 데이터가 있는 기간
  period: Period; // 왼쪽 그래프에서 고른 기간
  read: Readers;
  from: number; // 질문을 받은 때
};

export async function runChat({ name, model, tools, effort, messages, has, period, read, from }: Ask): Promise<ReadableStream<UIMessageChunk>> {
  const instructions =
    "당신은 공장 에너지 관리 도우미입니다. 항상 한국어로, 도구로 찾은 숫자만 근거로 짧게 답하세요. " +
    "숫자는 이 대화의 도구 결과에 있는 값을 그대로 옮기세요. 필요한 값이 도구 결과에 없으면 도구를 다시 부르고, 그래도 없으면 모른다고 답하세요. 기억이나 짐작으로 숫자를 만들지 마세요. " +
    "기간의 합계와 하루 평균은 도구 결과의 '전체'에 있는 값을 쓰고, 직접 더하지 마세요. " +
    "답은 마크다운으로 씁니다. 결론을 첫 문장에 쓰고, 셋 이상을 견주거나 늘어놓을 때는 표로, 중요한 값은 굵게 쓰세요. " +
    `데이터는 ${has.start} ~ ${has.end} 에 있습니다. '지난주'는 2025-04-07 ~ 2025-04-13 을 뜻합니다. '4월'처럼 달을 말하면 그 달에서 데이터가 있는 날 전부를 봅니다. ` +
    `사용자가 화면에서 보고 있는 기간은 ${period.start} ~ ${period.end} 입니다. 질문에 기간이 없으면 이 기간으로 답하고, 기간이 있으면 질문의 기간을 따르세요. ` +
    "주말에는 공장이 쉬어 사용량이 적은 것이 보통입니다. " +
    "날수가 다른 두 기간을 견줄 때는 사용량(kWh) 말고 하루평균kWh 나 평균kW 로 견주세요. ";
  // 도구를 못 부르는 모델에게는 도구 결과를 빼고 글만 준다
  const history = await convertToModelMessages(tools ? messages : messages.map((m) => ({ ...m, parts: m.parts.filter((p) => p.type === "text") })).filter((m) => m.parts.length > 0));
  const onError = (e: unknown) => e instanceof ToolProblem ? e.message : llmHint(e instanceof Error ? `${(e as { statusCode?: number }).statusCode ?? ""} ${e.message}` : String(e));
  // 답을 낱말 단위로 고르게 흘려보낸다. 한꺼번에 툭 나오지 않게.
  const smooth = smoothStream({ delayInMs: 10, chunking: "word" });

  // 길 1. 도구를 부를 줄 아는 모델: 생각 → 도구 → 결과 보기를 스스로 되풀이한다 (ReAct 방식). 최대 6번.
  if (tools) {
    const hasNumbers = messages.some((m) => m.parts.some((p) => isToolUIPart(p)));
    const result = streamText({
      model: model,
      instructions: instructions + "숫자가 필요하면 먼저 도구를 부르세요. 도구가 여러 번 필요하면 한꺼번에 부르세요. " +
        // 작은 로컬 모델은 이 말을 들으면 도구를 부르지 않고 말로만 끝낸다. 그래서 Gemini·Upstage 에만 시킨다
        (name === "ollama" ? "" : "도구를 부르기 전에는 무엇을 왜 찾는지 한 문장으로 먼저 쓰고, 바로 이어서 도구를 부르세요."),
      messages: history,
      tools: chatTools(read),
      stopWhen: isStepCount(MAX_STEPS),
      // 아직 읽은 숫자가 없으면 처음에는 꼭 도구를 부르게 한다. 맡겨 두면 가끔 도구 없이 숫자를 지어낸다 (Upstage 는 이 설정을 받는지 확인하지 못해 뺐다)
      // 마지막 번에는 도구를 못 부르게 한다. 조회만 하다 답 없이 끝나지 않게
      prepareStep: ({ stepNumber }) =>
        stepNumber === MAX_STEPS - 1 ? { toolChoice: "none" } : stepNumber === 0 && !hasNumbers && name !== "upstage" ? { toolChoice: "required" } : {},
      experimental_transform: smooth,
      ...effortOptions(effort),
      timeout: LIMIT[name === "ollama" ? "ollama" : "cloud"],
    });
    return toUIMessageStream({ stream: result.stream, onError }).pipeThrough(withTimes(from));
  }

  // 길 2. 도구를 못 부르는 모델(gemma3 등): 코드가 화면의 기간을 정해진 순서로 읽고, LLM 은 답만 쓴다.
  const stream = createUIMessageStream({
    onError,
    execute: async ({ writer }) => {
      writer.write({ type: "start" });
      const found: string[] = [];
      for (const [toolName, run] of Object.entries(read)) {
        writer.write({ type: "tool-input-available", toolCallId: toolName, toolName, input: period });
        try {
          const output = await run(period);
          writer.write({ type: "tool-output-available", toolCallId: toolName, output });
          found.push(`전체: ${JSON.stringify(output.전체)}\n` + output.자료.map((row, i) => `${i + 1}. ` + Object.entries(row).map(([k, v]) => (typeof v === "number" ? `${k}=${v}` : v)).join(" ")).join("\n"));
        } catch (e) {
          writer.write({ type: "tool-output-error", toolCallId: toolName, errorText: e instanceof Error ? e.message : String(e) });
          return;
        }
      }
      const result = streamText({
        model: model,
        instructions: `${instructions}\n\n아래가 찾은 데이터의 전부입니다. 다른 기간은 모른다고 하고, 왼쪽에서 기간을 바꾼 뒤 다시 물어 달라고 하세요.\n\n` +
          `[${period.start} ~ ${period.end} 설비별, 많이 쓴 순서]\n${found[0]}\n\n[${period.start} ~ ${period.end} 날짜별 공장 전체]\n${found[1]}`,
        messages: history,
        experimental_transform: smooth,
        ...effortOptions(effort),
        timeout: LIMIT[name === "ollama" ? "ollama" : "cloud"],
      });
      writer.merge(toUIMessageStream({ stream: result.stream, sendStart: false, onError }));
    },
  });
  return stream.pipeThrough(withTimes(from));
}
