// API 계층: GET /api/period  — DB 에 데이터가 있는 첫날과 마지막 날 (화면의 달력이 이 안에서만 고르게 한다)
import { connection } from "next/server";
import { getPeriod } from "@/lib/power";

export async function GET() {
  await connection(); // 빌드할 때 미리 만들어 두지 않고, 부를 때마다 새로 읽는다
  try {
    return Response.json(await getPeriod());
  } catch {
    return Response.json({ error: "DB에서 데이터 기간을 읽지 못했습니다." }, { status: 500 });
  }
}
