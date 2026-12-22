// API 계층: POST /api/chat  — 공장 데이터를 아는 AI 챗봇. 본체는 src/lib/agent.ts 에 있다.
// 키는 쓰는 사람이 화면에서 넣은 것이 요청 헤더로 온다. 서버는 그 요청에만 쓰고 저장하지 않는다(src/lib/llm.ts).
// 배포한 주소는 누구나 부를 수 있다. 대화의 크기에는 한도가 있지만 호출 횟수에는 없다. 그것까지 막으려면 로그인이나 횟수 제한이 따로 필요하다.
import { createUIMessageStreamResponse } from "ai";
import { cleanMessages, MAX_CHARS, runChat } from "@/lib/agent";
import { readers } from "@/lib/chatTools";
import { isDay } from "@/lib/dates";
import { canUseTools, pickModel } from "@/lib/llm";
import { getPeriod } from "@/lib/power";

export async function POST(request: Request) {
  const from = Date.now(); // 단계마다 걸린 시간을 재는 시작점
  const picked = pickModel(request);
  if ("error" in picked) return new Response(picked.error, { status: 401 });

  const body = (await request.json().catch(() => null)) as { messages?: unknown; period?: { start?: unknown; end?: unknown } } | null;
  const messages = cleanMessages(body?.messages);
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
  const period = isDay(start) && isDay(end) && start <= end ? { start, end } : { start: "2025-04-07", end: "2025-04-13" };

  const stream = await runChat({
    name: picked.name, model: picked.model, tools: await canUseTools(picked.name, picked.id),
    effort: request.headers.get("x-llm-effort"), messages, has, period, read: readers, from,
  });
  return createUIMessageStreamResponse({ stream });
}
