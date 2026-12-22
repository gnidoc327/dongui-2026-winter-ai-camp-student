"use client";
// 화면 계층: 예측 서버(Lambda 방식) 호출 결과 (/api/predict 사용)
import { useState } from "react";
import { addDays, type Period } from "@/lib/dates";

type ModelInfo = { test_mae_kw?: number; source?: string; trained_at?: string };
type Result = {
  prediction_kw?: number; actual_kw?: number | null; features?: Record<string, number>; model?: ModelInfo; error?: string;
  notice?: string;   // 오류가 아닌 안내. 배포한 사이트(Vercel)에서는 "예측 서버는 내 노트북에서만 동작합니다"가 온다
};

// 모델에 넣는 값(피처)의 이름을 사람이 읽는 말로
const FEATURES: Record<string, string> = { hour: "시각", dow: "요일(월=0)", lag_24: "어제 같은 시각 kW", lag_168: "지난주 같은 시각 kW", roll_24: "직전 24시간 평균 kW" };

export default function PredictPanel({ range }: { range: Period | null }) {
  const [ts, setTs] = useState("2025-04-09T14:00");
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    try {
      const res = await fetch(`/api/predict?ts=${ts}`);
      const text = await res.text();
      try {
        setResult(JSON.parse(text));
      } catch {
        setResult({ error: `서버 응답 오류 (HTTP ${res.status}). /check 화면에서 어디가 문제인지 확인하세요.` });
      }
    } catch (e) {
      setResult({ error: `서버에 연결하지 못했습니다: ${String(e)}` });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card">
      <h2>사용량 예측 (내 노트북의 예측 서버)</h2>
      <div className="row">
        {/* 예측에는 일주일 전 값이 필요해서 데이터가 시작되고 7일 뒤부터 고른다 */}
        <input type="datetime-local" value={ts} min={range ? `${addDays(range.start, 7)}T00:00` : undefined} max={range ? `${range.end}T23:00` : undefined} onChange={(e) => setTs(e.target.value)} />
        <button onClick={run} disabled={loading}>{loading ? "예측 중..." : "예측하기"}</button>
      </div>
      {result?.notice && <p>{result.notice}</p>}
      {result?.error && <p className="error">{result.error}</p>}
      {result?.prediction_kw !== undefined && (
        <p className="big">
          예측 <b>{result.prediction_kw} kW</b>
          {result.actual_kw != null && <>, 실제 <b>{result.actual_kw.toFixed(1)} kW</b></>}
        </p>
      )}
      {result?.features && (
        <p className="muted">
          모델에 넣은 값: {Object.entries(result.features).map(([k, v]) => `${FEATURES[k] ?? k} ${typeof v === "number" ? Number(v.toFixed(1)) : v}`).join(", ")}
        </p>
      )}
      {result?.model && (
        <p className="muted">
          모델: {result.model.source ?? "image"}, 4월 오차(MAE) {result.model.test_mae_kw} kW
          {result.model.trained_at && <>, 학습 {result.model.trained_at}</>}
        </p>
      )}
    </section>
  );
}
