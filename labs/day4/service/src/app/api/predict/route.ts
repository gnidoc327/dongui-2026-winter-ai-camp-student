// API 계층: GET /api/predict?ts=2025-04-09T14:00
// DB에서 피처를 만들어 예측 서버(Lambda 방식. 내 노트북의 가짜 AWS 안에 있다)에 보내고, 실제값과 함께 돌려준다.
import { getFeatures } from "@/lib/power";
import { getPredictUrl, predictOnlyOnLaptop } from "@/lib/predictUrl";

export async function GET(request: Request) {
  const ts = new URL(request.url).searchParams.get("ts") ?? "2025-04-09T14:00";
  // 배포한 사이트(Vercel)는 내 노트북 안의 예측 서버를 부를 수 없다. 고장이 아니므로 오류(error)가 아니라 안내(notice)로 돌려준다.
  if (predictOnlyOnLaptop()) {
    return Response.json({ notice: "예측 서버는 내 노트북에서만 동작합니다. 배포한 사이트에서는 예측을 볼 수 없습니다." });
  }
  const predictUrl = getPredictUrl();
  if (!predictUrl) {
    return Response.json(
      { error: "PREDICT_URL 이 설정되지 않았습니다. deploy_floci.sh 가 알려 준 주소를 .env.local 에 넣고 npm run dev 를 다시 실행하세요." },
      { status: 503 },
    );
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(ts)) {
    return Response.json({ error: "날짜·시각 형식이 틀렸습니다 (예: 2025-04-09T14:00)." }, { status: 400 });
  }
  if (!ts.endsWith(":00")) {
    return Response.json({ error: "예측은 1시간 단위입니다. 분을 00으로 맞추세요 (예: 14:00)." }, { status: 400 });
  }
  let features: Record<string, number | null>, actual: number | null;
  try {
    ({ features, actual } = await getFeatures(ts));
  } catch (e) {
    console.error("예측에 쓸 값 읽기 실패:", e instanceof Error ? e.message : e);
    return Response.json({ error: "DB에서 데이터를 읽지 못했습니다 (DATABASE_URL·데이터 넣기 확인, /check 1-1·2-1)." }, { status: 500 });
  }
  if (Object.values(features).some((v) => v === null)) {
    return Response.json({ error: `${ts} 의 앞쪽 데이터가 부족해 예측할 수 없습니다 (최소 1주 전 데이터 필요).` }, { status: 400 });
  }
  let res: Response;
  try {
    res = await fetch(predictUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(features),
    });
  } catch (e) {
    return Response.json({ error: "예측 서버(Lambda)에 연결하지 못했습니다 (PREDICT_URL 확인, /check 3-1).", detail: String(e) }, { status: 502 });
  }
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: `예측 서버 응답이 JSON 이 아닙니다 (HTTP ${res.status})`, detail: text.slice(0, 200) }, { status: 502 });
  }
  if (!res.ok || !Array.isArray(body.predictions)) {
    return Response.json({ error: `예측 서버 오류 (HTTP ${res.status})`, detail: body }, { status: 502 });
  }
  return Response.json({ ts, features, prediction_kw: body.predictions[0], actual_kw: actual, model: body.model });
}
