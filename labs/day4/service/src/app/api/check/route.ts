// API 계층: GET /api/check  — 배포가 제대로 됐는지 계층별로 검사한다. ?llm=1 이면 LLM 까지 실제로 불러 본다.
// 로컬(npm run dev)과 Vercel 에서 같은 검사를 한다. 키·비밀번호 값은 절대 돌려주지 않고 "있음/없음"만 알려 준다.
// 다른 점 하나: 예측 서버는 내 노트북 안(가짜 AWS)에 있어서 Vercel 이 부를 수 없다.
// 그래서 Vercel 에서는 예측에 걸린 검사(1-2, 3-1, 3-2, 4-1)를 실패(❌)가 아니라 건너뜀(⏭️)으로 보여 준다.
import { generateText } from "ai";
import { pool } from "@/lib/db";
import { getFeatures } from "@/lib/power";
import { llmHint } from "@/lib/agent";
import { pickModel } from "@/lib/llm";
import { getPredictUrl, isLocalUrl, predictOnlyOnLaptop } from "@/lib/predictUrl";

export const maxDuration = 60;

type Status = "ok" | "warn" | "fail" | "skip";
type Check = { id: string; layer: string; title: string; status: Status; detail: string; hint?: string };

const SAMPLE = { hour: 14, dow: 2, lag_24: 104.47, lag_168: 129.58, roll_24: 85.35 };
const LAPTOP_ONLY = "예측 서버는 내 노트북에서만";   // Vercel 에서 예측에 걸린 검사를 건너뛸 때 보여 주는 말

// 오류를 사람이 읽을 수 있게: 연결 오류는 여러 개가 묶여(AggregateError) 오므로 첫 번째 것의 코드·메시지를 꺼낸다
function errText(e: unknown): string {
  const err = e as { errors?: { code?: string; message?: string }[]; code?: string; message?: string };
  const first = err?.errors?.[0];
  const code = first?.code ?? err?.code;
  const msg = first?.message ?? err?.message ?? String(e);
  return (code && !msg.includes(code) ? `${code}: ${msg}` : msg).replace(/[\w.-]+\.neon\.tech/g, "(DB 서버)").slice(0, 160);
}

function withTimeout<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error(`${what} ${ms / 1000}초 안에 응답 없음`)), ms))]);
}

async function callLambda(url: string, body: object) {
  const res = await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });
  const text = await res.text();
  let json: { predictions?: number[]; model?: { source?: string; s3_error?: string; trained_at?: string } } = {};
  try { json = JSON.parse(text); } catch { /* JSON 이 아니면 아래에서 오류로 처리 */ }
  return { status: res.status, text, json };
}

export async function GET(request: Request) {
  const wantLlm = new URL(request.url).searchParams.get("llm") === "1";
  const onVercel = !!process.env.VERCEL;
  const where = onVercel ? "Vercel" : "로컬";
  const checks: Check[] = [];
  const add = (c: Check) => checks.push(c);

  // ── 1. 설정(환경변수) ───────────────────────────────
  const dbUrl = process.env.DATABASE_URL ?? "";
  if (!dbUrl) {
    add({ id: "1-1", layer: "설정", title: "DATABASE_URL", status: onVercel ? "fail" : "ok",
      detail: onVercel ? "없음" : "없음 → 로컬 기본값(docker compose) 사용",
      hint: "Vercel 프로젝트 → Storage 에서 Neon DB 를 이 프로젝트에 연결(Connect)한 뒤 Redeploy" });
  } else if (onVercel && isLocalUrl(dbUrl)) {
    add({ id: "1-1", layer: "설정", title: "DATABASE_URL", status: "fail", detail: "내 노트북 주소(localhost)가 들어 있음",
      hint: "Vercel 환경변수의 DATABASE_URL 을 지우고 Neon 연결로 자동 설정되게 한 뒤 Redeploy" });
  } else {
    add({ id: "1-1", layer: "설정", title: "DATABASE_URL", status: "ok", detail: isLocalUrl(dbUrl) ? "있음 (로컬 DB)" : "있음 (인터넷 DB)" });
  }

  const predictUrl = getPredictUrl();
  const predictOff = predictOnlyOnLaptop();   // Vercel 인데 PREDICT_URL 이 없거나 내 노트북 주소일 때
  if (predictOff) {
    add({ id: "1-2", layer: "설정", title: "PREDICT_URL", status: "skip",
      detail: predictUrl ? `${LAPTOP_ONLY} (넣어 둔 내 노트북 주소는 Vercel 에서 못 부릅니다)` : `${LAPTOP_ONLY} (Vercel 에는 넣지 않습니다)` });
  } else if (!predictUrl) {
    add({ id: "1-2", layer: "설정", title: "PREDICT_URL", status: "fail", detail: "없음",
      hint: ".env.local 에 PREDICT_URL 넣고 npm run dev 다시 실행" });
  } else {
    add({ id: "1-2", layer: "설정", title: "PREDICT_URL", status: "ok", detail: isLocalUrl(predictUrl) ? "있음 (로컬 Floci)" : "있음" });
  }

  // LLM 키는 화면에서 넣은 것이 헤더로 온다. 터미널 검사(npm run check)에는 키가 오지 않으므로 없으면 건너뜀으로 둔다.
  const picked = pickModel(request);
  if ("error" in picked) {
    add({ id: "1-3", layer: "설정", title: "LLM 설정", status: "skip", detail: "키는 챗봇 화면에서 넣습니다 (넣은 브라우저에만 저장)" });
  } else {
    add({ id: "1-3", layer: "설정", title: "LLM 설정", status: "ok", detail: picked.name === "ollama" ? `ollama ${picked.id} (내 노트북)` : `${picked.name} · 화면에서 넣은 키 있음` });
  }

  // ── 2. 데이터(DB) ─────────────────────────────────
  let dbOk = false;
  try {
    const t0 = Date.now();
    await withTimeout(pool.query("SELECT 1"), 10000, "DB가");
    add({ id: "2-1", layer: "데이터", title: "DB 연결", status: "ok", detail: `${Date.now() - t0}ms` });
    dbOk = true;
  } catch (e) {
    add({ id: "2-1", layer: "데이터", title: "DB 연결", status: "fail", detail: errText(e),
      hint: onVercel ? "Neon 이 이 프로젝트에 연결됐는지(Storage), DATABASE_URL 이 있는지 확인"
                     : "docker compose ps 로 postgres 가 떠 있는지 확인 (cd day4 && docker compose up -d)" });
  }
  if (dbOk) {
    const loadHint = onVercel ? "labs 폴더에서 uv run python day4/db/load_to_postgres.py --ask (Neon 주소 붙여 넣기)" : "labs 폴더에서 uv run python day4/db/load_to_postgres.py";
    try {
      const { rows } = await pool.query(
        `SELECT (SELECT count(*) FROM power_hourly)::int AS n, (SELECT count(*) FROM equipment)::int AS eq,
                (SELECT to_char(max(ts), 'YYYY-MM-DD') FROM power_hourly) AS last`);
      const r = rows[0];
      add({ id: "2-2", layer: "데이터", title: "DB 데이터", status: r.n > 0 ? "ok" : "fail",
        detail: `측정값 ${r.n.toLocaleString()}행 · 설비 ${r.eq}개 · 마지막 ${r.last ?? "-"}`,
        hint: loadHint });
    } catch (e) {
      add({ id: "2-2", layer: "데이터", title: "DB 데이터", status: "fail", detail: errText(e),
        hint: `표가 없습니다. ${loadHint}` });
    }
  } else {
    add({ id: "2-2", layer: "데이터", title: "DB 데이터", status: "skip", detail: "DB 연결부터" });
  }

  // ── 3. 예측 모델(Lambda) ─────────────────────────────
  let lambdaOk = false;
  if (predictOff) {
    add({ id: "3-1", layer: "모델", title: "예측 서버 호출", status: "skip", detail: LAPTOP_ONLY });
    add({ id: "3-2", layer: "모델", title: "모델 출처", status: "skip", detail: LAPTOP_ONLY });
  } else if (!predictUrl) {
    add({ id: "3-1", layer: "모델", title: "예측 서버 호출", status: "skip", detail: "PREDICT_URL 부터" });
  } else {
    // 예측 서버가 내 노트북의 가짜 AWS(Floci)에 있으면 check_aws.py 가 그쪽을 단계별로 알려 준다.
    // 다른 곳에 올린 예측 서버의 주소를 넣었다면 그 주소와 서버를 확인하게 한다.
    const onFloci = isLocalUrl(predictUrl);
    const flociCheck = "labs 폴더에서 uv run python day4/lambda/check_aws.py";
    const otherCheck = "주소를 끝까지 정확히 복사했는지, 그 예측 서버가 켜져 있는지 확인";
    try {
      const r = await callLambda(predictUrl, SAMPLE);
      const pred = r.json.predictions?.[0];
      if (r.status === 200 && typeof pred === "number") {
        lambdaOk = true;
        add({ id: "3-1", layer: "모델", title: "예측 서버 호출", status: "ok", detail: `예측 ${pred} kW · 학습 ${r.json.model?.trained_at ?? "-"}` });
        const src = r.json.model?.source ?? "";
        add({ id: "3-2", layer: "모델", title: "모델 출처", status: src.startsWith("s3://") ? "ok" : "warn",
          detail: src.startsWith("s3://") ? src : `image (S3에서 못 받음 ${r.json.model?.s3_error ?? ""})`.slice(0, 160),
          hint: onFloci ? `예측은 됩니다. ${flociCheck} 로 S3 모델 파일(4번) 확인` : "예측은 됩니다. 그 예측 서버가 S3 에서 모델을 읽는지 확인" });
      } else {
        add({ id: "3-1", layer: "모델", title: "예측 서버 호출", status: "fail", detail: `HTTP ${r.status}: ${r.text.slice(0, 120)}`,
          hint: onFloci ? `${flociCheck} (Floci) 로 어디가 문제인지 확인` : otherCheck });
      }
    } catch (e) {
      add({ id: "3-1", layer: "모델", title: "예측 서버 호출", status: "fail", detail: errText(e),
        hint: onFloci ? "Floci 가 켜져 있는지(docker compose ps), deploy_floci.sh 를 다시" : otherCheck });
    }
  }

  // ── 4. 전체 경로: DB → 피처 → Lambda (화면의 "예측하기"와 같은 길) ────
  if (dbOk && lambdaOk) {
    try {
      const { features, actual } = await getFeatures("2025-04-09T14:00");
      if (Object.values(features).some((v) => v === null)) throw new Error("2025-04-09 앞쪽 데이터가 DB에 없음");
      const r = await callLambda(predictUrl, features);
      add({ id: "4-1", layer: "전체", title: "DB → 예측 (2025-04-09 14시)", status: r.status === 200 ? "ok" : "fail",
        detail: `예측 ${r.json.predictions?.[0]} kW · 실제 ${actual != null ? Number(actual).toFixed(1) : "-"} kW`,
        hint: "DB 데이터를 다시 넣어 보기 (load_to_postgres.py)" });
    } catch (e) {
      add({ id: "4-1", layer: "전체", title: "DB → 예측 (2025-04-09 14시)", status: "fail", detail: errText(e),
        hint: "DB 데이터를 다시 넣어 보기 (load_to_postgres.py)" });
    }
  } else {
    add({ id: "4-1", layer: "전체", title: "DB → 예측 (2025-04-09 14시)", status: "skip", detail: predictOff ? LAPTOP_ONLY : "DB와 예측 서버부터" });
  }

  // ── 5. LLM (무료 한도를 아끼려고 요청할 때만 실제로 부름) ─────
  if (!wantLlm) {
    add({ id: "5-1", layer: "LLM", title: "LLM 호출", status: "skip", detail: "\"LLM까지 검사\"를 누르면 실제로 한 번 불러 봅니다" });
  } else if ("error" in picked) {
    add({ id: "5-1", layer: "LLM", title: "LLM 호출", status: "fail", detail: "키 없음", hint: "브라우저로 내 사이트를 열어 챗봇 칸에 키를 넣고, /check 화면의 \"LLM까지 검사\"를 누르기" });
  } else {
    try {
      const t0 = Date.now();
      const r = await withTimeout(generateText({ model: picked.model, prompt: "'확인'이라고만 답하세요.", maxOutputTokens: 20 }), 30000, "LLM이");
      add({ id: "5-1", layer: "LLM", title: "LLM 호출", status: "ok", detail: `"${r.text.trim().slice(0, 20)}" · ${Date.now() - t0}ms` });
    } catch (e) {
      const msg = errText(e);
      add({ id: "5-1", layer: "LLM", title: "LLM 호출", status: "fail", detail: msg.slice(0, 160), hint: llmHint(msg) });
    }
  }

  const count = (s: Status) => checks.filter((c) => c.status === s).length;
  return Response.json({
    where, checkedAt: new Date().toISOString(),
    summary: { ok: count("ok"), warn: count("warn"), fail: count("fail"), skip: count("skip") },
    checks,
  });
}
