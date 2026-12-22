"use client";
// 화면 계층: 기간 고르기 + 요약 숫자 + 부하 그래프 + 설비별 표 (/api/usage 사용)
import { useEffect, useState } from "react";
import { addDays, isDay, periodChoices, type Period } from "@/lib/dates";
import LoadChart from "./LoadChart";

type Usage = {
  hourly: { ts: string; total_kw: number }[];
  byEquipment: { equipment: string; kwh: number; avg_kw: number; power_factor: number }[];
  error?: string;
};

/** 날짜 칸 하나. 자판으로 연도를 치는 중에는 0002년 같은 값이 잠깐 온다. 그동안은 친 글자를 그대로 두고, 칸을 떠날 때 기간 안으로 맞춘다 */
function DayInput({ value, range, onPick }: { value: string; range: Period | null; onPick: (day: string) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <input
      type="date" required value={typed ?? value} min={range?.start} max={range?.end}
      onChange={(e) => {
        const day = e.target.value;
        setTyped(day);
        if (isDay(day) && day >= (range?.start ?? "1900-01-01") && day <= (range?.end ?? "2999-12-31")) onPick(day);
      }}
      onBlur={() => { if (typed) onPick(typed); setTyped(null); }}
    />
  );
}

export default function UsagePanel({ period, range, onChange }: { period: Period; range: Period | null; onChange: (p: Period) => void }) {
  const { start, end } = period;
  const [data, setData] = useState<(Usage & { of: string }) | null>(null);
  const asked = `${start}~${end}`;
  const [before, setBefore] = useState(period); // 날짜 칸을 누를 때의 기간. "31"을 치는 중의 3일 때문에 다른 쪽 날짜가 끌려가지 않게

  useEffect(() => {
    let old = false; // 날짜를 빨리 바꾸면 먼저 부른 답이 늦게 올 수 있다. 늦은 답은 버린다
    fetch(`/api/usage?start=${start}&end=${addDays(end, 1)}`)   // API 의 end 는 들어가지 않는 날이라 하루를 더한다
      .then(async (r) => {
        const text = await r.text();
        try {
          return JSON.parse(text) as Usage;
        } catch {
          return { hourly: [], byEquipment: [], error: `서버 응답 오류 (HTTP ${r.status}). /check 화면에서 어디가 문제인지 확인하세요.` };
        }
      })
      .catch((e) => ({ hourly: [], byEquipment: [], error: `서버에 연결하지 못했습니다: ${String(e)}` }))
      .then((d) => { if (!old) setData({ ...d, of: `${start}~${end}` }); });
    return () => { old = true; };
  }, [start, end]);

  // 데이터가 있는 날만 고르게 한다. 글자로 직접 쳐서 넣은 날짜도 기간 안으로 맞춘다.
  const pick = (which: "start" | "end", day: string) => {
    if (!isDay(day)) return;
    const d = range && day < range.start ? range.start : range && day > range.end ? range.end : day;
    onChange(which === "start" ? { start: d, end: d > before.end ? d : before.end } : { start: d < before.start ? d : before.start, end: d });
  };
  const controls = (
    <div className="controls">
      {range && (
        <div className="choices" role="group" aria-label="기간 한 번에 고르기">
          {periodChoices(range).map((c) => (
            <button key={c.name} type="button" aria-pressed={c.period.start === start && c.period.end === end} title={`${c.period.start} ~ ${c.period.end}`} onClick={() => onChange(c.period)}>{c.name}</button>
          ))}
        </div>
      )}
      <div className="dates" onFocus={() => setBefore(period)}>
        <label>시작 <DayInput value={start} range={range} onPick={(day) => pick("start", day)} /></label>
        <label>끝 <DayInput value={end} range={range} onPick={(day) => pick("end", day)} /></label>
      </div>
    </div>
  );
  const note = range && <p className="muted">데이터는 {range.start}부터 {range.end}까지 있습니다. 1주·1개월 같은 기간은 데이터의 마지막 날부터 거꾸로 셉니다.</p>;
  if (!data) return <section className="card">{controls}<div className="wait" role="status">불러오는 중…</div></section>;
  // 오류여도 날짜 칸은 남겨 둔다 (다른 기간을 고를 수 있게)
  if (data.error) return <section className="card">{controls}<p className="error">{data.error}</p></section>;

  const total = data.byEquipment.reduce((s, e) => s + e.kwh, 0);
  const max = data.hourly.reduce((m, p) => (p.total_kw > m.total_kw ? p : m), { ts: "", total_kw: 0 });
  const measured = data.hourly.filter((p) => p.total_kw !== null); // 값이 없는 시간은 평균에서 뺀다
  const avg = measured.reduce((s, p) => s + p.total_kw, 0) / Math.max(measured.length, 1);
  const low = data.byEquipment.filter((e) => e.power_factor < 80).length;
  const most = Math.max(...data.byEquipment.map((e) => e.kwh), 1);
  const one = { maximumFractionDigits: 1 };

  return (
    // 기간을 바꾸면 새 값이 올 때까지 앞의 값을 흐리게 둔다. 화면이 깜빡이지 않게
    <section className={data.of === asked ? "card" : "card stale"} aria-busy={data.of !== asked}>
      {controls}
      <dl className="figures">
        <div><dt>총 사용량</dt><dd>{Math.round(total).toLocaleString()} <small>kWh</small></dd></div>
        <div><dt>최대 전력</dt><dd>{max.total_kw.toLocaleString(undefined, one)} <small>kW{max.ts && `, ${Number(max.ts.slice(5, 7))}/${Number(max.ts.slice(8, 10))} ${Number(max.ts.slice(11, 13))}시`}</small></dd></div>
        <div><dt>평균 전력</dt><dd>{avg.toLocaleString(undefined, one)} <small>kW</small></dd></div>
        <div><dt>역률 80% 미만</dt><dd className={low ? "warn" : ""}>{low} <small>대</small></dd></div>
      </dl>
      <h2>{data.hourly.length > 31 * 24 ? "공장 전체 날짜별 사용량 (kWh)" : "공장 전체 전력 (1시간 평균, kW)"}</h2>
      <LoadChart hourly={data.hourly} />
      {note}
      <h2>설비별 사용량</h2>
      <div className="scroll">
        <table className="equipment">
          <thead><tr><th>설비</th><th>사용량(kWh)</th><th>평균(kW)</th><th>역률(%)</th></tr></thead>
          <tbody>
            {data.byEquipment.map((e) => (
              <tr key={e.equipment}>
                <td>{e.equipment}<span className="share" style={{ width: `${(e.kwh / most) * 100}%` }} /></td>
                <td>{e.kwh.toLocaleString(undefined, { minimumFractionDigits: 1 })}</td><td>{e.avg_kw.toFixed(2)}</td>
                <td className={e.power_factor < 80 ? "warn" : ""}>{e.power_factor.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
