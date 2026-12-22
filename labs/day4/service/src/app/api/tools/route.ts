// API 계층: GET /api/tools?name=usageByDay&start=2025-04-07&end=2025-04-13
// 챗봇을 브라우저에서 돌릴 때(Ollama) 도구가 DB 를 읽는 창구. DB 주소는 서버에만 있다.
import { ToolProblem, type Readers } from "@/lib/agent";
import { readers } from "@/lib/chatTools";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const name = q.get("name") ?? "";
  if (!Object.hasOwn(readers, name)) return Response.json({ error: "그런 도구가 없습니다." }, { status: 404 });
  try {
    return Response.json(await readers[name as keyof Readers]({ start: q.get("start") ?? "", end: q.get("end") ?? "" }));
  } catch (e) {
    if (e instanceof ToolProblem) return Response.json({ error: e.message }, { status: 400 });
    return Response.json({ error: "DB에서 사용량을 읽지 못했습니다. /check 화면의 DB 칸을 먼저 확인하세요" }, { status: 500 });
  }
}
