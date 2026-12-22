// API 계층: GET /api/models  — 내 노트북에 받아 둔 Ollama 모델 목록 (화면의 모델 고르기에 쓴다)
import { connection } from "next/server";
import { ollamaModels } from "@/lib/llm";

export async function GET() {
  await connection(); // 빌드할 때 미리 만들어 두지 않고, 부를 때마다 새로 읽는다
  // Vercel 은 인터넷에 있어서 내 노트북의 Ollama 가 보이지 않는다
  if (process.env.VERCEL) return Response.json({ models: [], reason: "Ollama는 내 노트북의 http://localhost:3000 에서만 됩니다." });
  try {
    const models = await ollamaModels();
    return Response.json({ models, reason: models.length ? "" : "받아 둔 모델이 없습니다. 터미널에서 ollama pull gemma3:4b" });
  } catch {
    return Response.json({ models: [], reason: "Ollama에 연결하지 못했습니다. Ollama가 켜져 있는지 보세요." });
  }
}
