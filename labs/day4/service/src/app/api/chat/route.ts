// API 계층: POST /api/chat  — 공장 데이터를 아는 AI 챗봇 (Vercel AI SDK)
// 키는 쓰는 사람이 화면에서 넣은 것이 요청 헤더로 온다. 서버는 그 요청에만 쓰고 저장하지 않는다(src/lib/llm.ts).
import { convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, isStepCount, smoothStream, streamText, toUIMessageStream, type UIMessage } from "ai";
import { chatTools, ToolProblem, usageByDay, usageByEquipment } from "@/lib/chatTools";
import { isDay } from "@/lib/dates";
import { canUseTools, effortOptions, llmHint, pickModel } from "@/lib/llm";
import { getPeriod } from "@/lib/power";
import { withTimes } from "@/lib/times";

// 배포한 주소는 누구나 부를 수 있다. 요청 한 번에 LLM으로 보내는 대화의 크기를 정해 둔다.
// (호출 횟수 제한은 아니다. 계속 부르는 것까지 막으려면 로그인이나 횟수 제한이 따로 필요하다)
const MAX_MESSAGES = 20;
const MAX_CHARS = 8000;
const MAX_STEPS = 6; // 질문 하나에 LLM 을 부르는 횟수의 한도
// LLM 이 멈춘 채로 있으면 끊는다. 한 단계 60초, 모두 합쳐 3분 (Vercel 은 5분이 되면 말없이 끊는다)
const LIMIT = { stepMs: 60_000, totalMs: 180_000 };

export async function POST(request: Request) {
  const from = Date.now(); // 단계마다 걸린 시간을 재는 시작점
  const picked = pickModel(request);
  if ("error" in picked) return new Response(picked.error, { status: 401 });

  const body = (await request.json().catch(() => null)) as { messages?: unknown; period?: { start?: unknown; end?: unknown } } | null;
  // 화면이 보내는 것은 사용자와 도우미의 말뿐이다. 그 밖의 역할(system)과 모양이 다른 값은 버린다. 밖에서 지시문을 바꿔치기하지 못하게.
  const messages = (Array.isArray(body?.messages) ? (body.messages as UIMessage[]) : [])
    .filter((m) => m && typeof m === "object" && (m.role === "user" || m.role === "assistant"))
    // 앞 대화는 글만 남긴다. 도구 결과는 이번 질문에서 새로 읽는다 (화면이 꾸며 낸 도구 결과를 믿지 않게)
    .map((m) => ({ ...m, parts: (Array.isArray(m.parts) ? m.parts : []).filter((p) => p?.type === "text" && typeof p.text === "string" && p.text) }))
    .filter((m) => m.parts.length > 0)
    .slice(-MAX_MESSAGES);
  // 대화가 길어지면 오래된 말부터 뺀다. 마지막 질문은 남기고, 맨 앞은 사용자의 말이 되게 한다.
  while (messages.length > 1 && (JSON.stringify(messages).length > MAX_CHARS || messages[0].role !== "user")) messages.shift();
  if (messages.length === 0) return Response.json({ error: "질문이 없습니다." }, { status: 400 });
  if (JSON.stringify(messages).length > MAX_CHARS) {
    return Response.json({ error: "질문이 너무 깁니다. 짧게 나눠 물어보세요." }, { status: 400 });
  }

  let has; // 데이터가 있는 기간
  try {
    has = await getPeriod();
  } catch {
    return new Response("DB에서 사용량을 읽지 못했습니다. /check 화면의 DB 칸을 먼저 확인하세요.", { status: 500 });
  }
  // 왼쪽 그래프에서 고른 기간. 화면이 함께 보내 준다
  const { start, end } = body?.period ?? {};
  const seen = isDay(start) && isDay(end) && start <= end ? { start, end } : { start: "2025-04-07", end: "2025-04-13" };

  const instructions =
    "당신은 공장 에너지 관리 도우미입니다. 항상 한국어로, 도구로 찾은 숫자만 근거로 짧게 답하세요. " +
    "찾은 데이터에 없는 내용은 모른다고 답하세요. " +
    `데이터는 ${has.start} ~ ${has.end} 에 있습니다. '지난주'는 2025-04-07 ~ 2025-04-13 을 뜻합니다. '4월'처럼 달을 말하면 그 달에서 데이터가 있는 날 전부를 봅니다. ` +
    `사용자가 화면에서 보고 있는 기간은 ${seen.start} ~ ${seen.end} 입니다. 질문에 기간이 없으면 이 기간으로 답하고, 기간이 있으면 질문의 기간을 따르세요. ` +
    "주말에는 공장이 쉬어 사용량이 적은 것이 보통입니다. " +
    "날수가 다른 두 기간을 견줄 때는 사용량(kWh) 말고 평균kW 로 견주세요. ";
  const history = await convertToModelMessages(messages);
  const onError = (e: unknown) => e instanceof ToolProblem ? e.message : llmHint(e instanceof Error ? `${(e as { statusCode?: number }).statusCode ?? ""} ${e.message}` : String(e));
  // 답을 낱말 단위로 고르게 흘려보낸다. 한꺼번에 툭 나오지 않게.
  const smooth = smoothStream({ delayInMs: 10, chunking: "word" });

  // 길 1. 도구를 부를 줄 아는 모델: 생각 → 도구 → 결과 보기를 스스로 되풀이한다 (ReAct 방식). 최대 6번.
  if (await canUseTools(picked.name, picked.id)) {
    const result = streamText({
      model: picked.model,
      instructions: instructions + "숫자가 필요하면 먼저 도구를 부르세요. 도구가 여러 번 필요하면 한꺼번에 부르세요. " +
        // 작은 로컬 모델은 이 말을 들으면 도구를 부르지 않고 말로만 끝낸다. 그래서 Gemini·Upstage 에만 시킨다
        (picked.name === "ollama" ? "" : "도구를 부르기 전에는 무엇을 왜 찾는지 한 문장으로 먼저 쓰고, 바로 이어서 도구를 부르세요."),
      messages: history,
      tools: chatTools,
      stopWhen: isStepCount(MAX_STEPS),
      // 마지막 번에는 도구를 못 부르게 한다. 조회만 하다 답 없이 끝나지 않게
      prepareStep: ({ stepNumber }) => (stepNumber === MAX_STEPS - 1 ? { toolChoice: "none" } : {}),
      experimental_transform: smooth,
      ...effortOptions(request),
      timeout: LIMIT,
    });
    return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream, onError }).pipeThrough(withTimes(from)) });
  }

  // 길 2. 도구를 못 부르는 모델(gemma3 등): 코드가 화면의 기간을 정해진 순서로 읽고, LLM 은 답만 쓴다.
  const stream = createUIMessageStream({
    onError,
    execute: async ({ writer }) => {
      writer.write({ type: "start" });
      const found: string[] = [];
      for (const [toolName, read] of Object.entries({ usageByEquipment, usageByDay })) {
        writer.write({ type: "tool-input-available", toolCallId: toolName, toolName, input: seen });
        try {
          const output = await read(seen);
          writer.write({ type: "tool-output-available", toolCallId: toolName, output });
          found.push(output.자료.map((row, i) => `${i + 1}. ` + Object.entries(row).map(([k, v]) => (typeof v === "number" ? `${k}=${v}` : v)).join(" ")).join("\n"));
        } catch (e) {
          writer.write({ type: "tool-output-error", toolCallId: toolName, errorText: e instanceof Error ? e.message : String(e) });
          return;
        }
      }
      const result = streamText({
        model: picked.model,
        instructions: `${instructions}\n\n아래가 찾은 데이터의 전부입니다. 다른 기간은 모른다고 하고, 왼쪽에서 기간을 바꾼 뒤 다시 물어 달라고 하세요.\n\n` +
          `[${seen.start} ~ ${seen.end} 설비별, 많이 쓴 순서]\n${found[0]}\n\n[${seen.start} ~ ${seen.end} 날짜별 공장 전체]\n${found[1]}`,
        messages: history,
        experimental_transform: smooth,
        ...effortOptions(request),
        timeout: LIMIT,
      });
      writer.merge(toUIMessageStream({ stream: result.stream, sendStart: false, onError }));
    },
  });
  return createUIMessageStreamResponse({ stream: stream.pipeThrough(withTimes(from)) });
}
