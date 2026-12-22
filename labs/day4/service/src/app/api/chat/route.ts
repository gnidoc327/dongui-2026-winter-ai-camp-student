// API 계층: POST /api/chat  — 공장 데이터를 아는 AI 챗봇 (Vercel AI SDK)
// 키는 쓰는 사람이 화면에서 넣은 것이 요청 헤더로 온다. 서버는 그 요청에만 쓰고 저장하지 않는다(src/lib/llm.ts).
import { streamText, convertToModelMessages, createUIMessageStreamResponse, toUIMessageStream, type UIMessage } from "ai";
import { llmHint, pickModel } from "@/lib/llm";
import { getUsage } from "@/lib/power";

// 배포한 주소는 누구나 부를 수 있다. 요청 한 번에 LLM으로 보내는 대화의 크기를 정해 둔다.
// (호출 횟수 제한은 아니다. 계속 부르는 것까지 막으려면 로그인이나 횟수 제한이 따로 필요하다)
const MAX_MESSAGES = 20;
const MAX_CHARS = 8000;

export async function POST(request: Request) {
  const picked = pickModel(request);
  if ("error" in picked) return new Response(picked.error, { status: 401 });

  const body = (await request.json().catch(() => null)) as { messages?: unknown } | null;
  // 화면이 보내는 것은 사용자와 도우미의 말뿐이다. 그 밖의 역할(system)과 모양이 다른 값은 버린다. 밖에서 지시문을 바꿔치기하지 못하게.
  const messages = (Array.isArray(body?.messages) ? (body.messages as UIMessage[]) : [])
    .filter((m) => m && typeof m === "object" && (m.role === "user" || m.role === "assistant"))
    .slice(-MAX_MESSAGES);
  // 대화가 길어지면 오래된 말부터 뺀다. 마지막 질문은 남기고, 맨 앞은 사용자의 말이 되게 한다.
  while (messages.length > 1 && (JSON.stringify(messages).length > MAX_CHARS || messages[0].role !== "user")) messages.shift();
  if (messages.length === 0) return Response.json({ error: "질문이 없습니다." }, { status: 400 });
  if (JSON.stringify(messages).length > MAX_CHARS) {
    return Response.json({ error: "질문이 너무 깁니다. 짧게 나눠 물어보세요." }, { status: 400 });
  }
  // 원본 데이터 대신 집계한 숫자만 LLM에 준다
  let week;
  try {
    week = await getUsage("2025-04-07", "2025-04-14");
  } catch {
    return Response.json({ error: "DB에서 사용량을 읽지 못했습니다. /check 화면의 DB 칸을 먼저 확인하세요." }, { status: 500 });
  }
  const context = week.byEquipment.map((e) => `${e.equipment}: ${e.kwh}kWh, 평균 ${e.avg_kw}kW, 역률 ${e.power_factor}%`).join("\n");

  const result = streamText({
    model: picked.model,
    instructions:
      "당신은 공장 에너지 관리 도우미입니다. 항상 한국어로, 아래 데이터에 있는 숫자만 근거로 짧게 답하세요. " +
      "데이터에 없는 내용은 모른다고 답하세요.\n\n[2025-04-07 ~ 04-13 설비별 사용량]\n" + context,
    messages: await convertToModelMessages(messages),
  });
  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream, onError: (e) => llmHint(e instanceof Error ? `${(e as { statusCode?: number }).statusCode ?? ""} ${e.message}` : String(e)) }) });
}
