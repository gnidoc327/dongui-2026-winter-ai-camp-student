// 데이터 계층: PostgreSQL 연결 (로컬은 docker compose, 배포는 Neon)
import { Pool } from "pg";

const url = process.env.DATABASE_URL ?? "postgresql://app:app@localhost:5432/factory";

// 개발 서버가 파일을 다시 불러와도 연결을 하나만 쓰도록 전역에 보관
const g = globalThis as unknown as { pgPool?: Pool };
function makePool() {
  const p = new Pool({ connectionString: url, max: 5 });
  // 쉬고 있던 연결이 끊기면(Neon 은 안 쓰면 자동으로 멈춤) pg 가 'error' 를 알린다.
  // 받는 곳이 없으면 서버가 통째로 죽으므로, 기록만 남기고 다음 요청에서 다시 연결하게 둔다.
  p.on("error", (e) => console.error("DB 연결이 끊겼습니다(다음 요청에서 다시 연결):", e.message));
  return p;
}
export const pool = g.pgPool ?? makePool();
if (process.env.NODE_ENV !== "production") g.pgPool = pool;
