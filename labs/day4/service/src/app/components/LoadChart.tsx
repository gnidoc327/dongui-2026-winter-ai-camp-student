"use client";
// 화면 계층: 부하 그래프. 31일까지는 1시간 평균 전력(선), 더 길면 날짜별 사용량(막대). 차트 라이브러리 없이 SVG 로 그린다.
import { useEffect, useRef, useState } from "react";

type Point = { ts: string; total_kw: number };
type Mark = { ts: string; value: number };

const H = 260, LEFT = 46, RIGHT = 14, TOP = 26, BOTTOM = 26;
const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
const dow = (ts: string) => new Date(`${ts.slice(0, 10)}T00:00:00Z`).getUTCDay();
const short = (ts: string) => `${Number(ts.slice(5, 7))}/${Number(ts.slice(8, 10))}`;

/** 눈금을 1·2·5 단위로 끊는다 */
function ticks(max: number) {
  const rough = max / 4, unit = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * unit).find((s) => s >= rough) ?? rough;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

export default function LoadChart({ hourly: all }: { hourly: Point[] }) {
  const hourly = all.filter((p) => p.total_kw !== null); // 센서가 끊겨 값이 없는 시간은 뺀다
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [at, setAt] = useState<number | null>(null); // 마우스나 화살표 키로 가리킨 점

  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([e]) => setWidth(Math.max(e.contentRect.width, 280)));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const byDay = new Map<string, number>();
  for (const p of hourly) byDay.set(p.ts.slice(0, 10), (byDay.get(p.ts.slice(0, 10)) ?? 0) + p.total_kw);
  const daily = byDay.size > 31;
  const marks: Mark[] = daily ? [...byDay].map(([ts, value]) => ({ ts, value })) : hourly.map((p) => ({ ts: p.ts, value: p.total_kw }));
  if (marks.length === 0) return <p className="muted">이 기간에는 데이터가 없습니다. 어느 날짜를 골라도 이렇게 나오면 DB에 데이터를 아직 넣지 않은 것입니다(/check 의 2-2).</p>;

  const unit = daily ? "kWh" : "kW";
  const yTicks = ticks(Math.max(...marks.map((m) => m.value), 1));
  const top = yTicks[yTicks.length - 1];
  const slot = (width - LEFT - RIGHT) / marks.length;
  const x = (i: number) => LEFT + (i + 0.5) * slot;
  const y = (v: number) => TOP + (1 - v / top) * (H - TOP - BOTTOM);
  const peak = marks.reduce((best, m, i) => (m.value > marks[best].value ? i : best), 0);

  // 날짜 글자: 하루의 첫 점마다. 겹치지 않게 며칠씩 건너뛴다
  const starts = marks.flatMap((m, i) => (i === 0 || m.ts.slice(0, 10) !== marks[i - 1].ts.slice(0, 10) ? [i] : []));
  const every = Math.ceil(starts.length / Math.floor((width - LEFT - RIGHT) / 58));
  const move = (i: number) => setAt(Math.min(Math.max(i, 0), marks.length - 1));
  const shown = at !== null && marks[at] ? marks[at] : null;

  return (
    <div className="loadchart" ref={box}>
      <svg
        width={width} height={H} role="img" tabIndex={0}
        aria-label={`${daily ? "날짜별 사용량" : "시간별 전력"} 그래프. 가장 높은 값은 ${marks[peak].ts.replace("T", " ")} ${Math.round(marks[peak].value).toLocaleString()} ${unit}`}
        onPointerMove={(e) => move(Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - LEFT) / slot))}
        onPointerLeave={() => setAt(null)}
        onBlur={() => setAt(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); move((at ?? peak) + (e.key === "ArrowRight" ? 1 : -1)); }
        }}
      >
        {/* 주말: 공장이 쉬는 날을 옅게 칠한다 */}
        {starts.map((i, n) => {
          const next = starts[n + 1] ?? marks.length;
          return [0, 6].includes(dow(marks[i].ts)) && <rect key={i} className="weekend" x={LEFT + i * slot} width={(next - i) * slot} y={TOP} height={H - TOP - BOTTOM} />;
        })}
        {yTicks.map((v) => (
          <g key={v}>
            <line className="gridline" x1={LEFT} x2={width - RIGHT} y1={y(v)} y2={y(v)} />
            <text className="tick" x={LEFT - 8} y={y(v) + 4} textAnchor="end">{v.toLocaleString()}</text>
          </g>
        ))}
        <text className="tick" x={LEFT - 8} y={12} textAnchor="end">{unit}</text>
        {starts.map((i, n) => n % every === 0 && (
          <text key={i} className="tick" x={daily ? x(i) : LEFT + i * slot} y={H - 8} textAnchor={daily ? "middle" : "start"}>
            {short(marks[i].ts)}{!daily && every === 1 && ` ${DAYS[dow(marks[i].ts)]}`}
          </text>
        ))}
        {daily
          ? marks.map((m, i) => <rect key={m.ts} className={i === at ? "bar on" : "bar"} x={LEFT + i * slot + slot * 0.12} width={Math.max(slot * 0.76, 1)} y={y(m.value)} height={y(0) - y(m.value)} rx={Math.min(2, slot / 4)} />)
          : (
            <>
              <polygon className="area" points={`${x(0)},${y(0)} ${marks.map((m, i) => `${x(i)},${y(m.value)}`).join(" ")} ${x(marks.length - 1)},${y(0)}`} />
              <polyline className="line" points={marks.map((m, i) => `${x(i)},${y(m.value)}`).join(" ")} />
            </>
          )}
        {!shown && (
          <g>
            {!daily && <circle className="dot" cx={x(peak)} cy={y(marks[peak].value)} r={4} />}
            <text className="peak" x={Math.min(Math.max(x(peak), LEFT + 50), width - 60)} y={y(marks[peak].value) - 9} textAnchor="middle">최대 {marks[peak].value.toLocaleString(undefined, { maximumFractionDigits: daily ? 0 : 1 })}</text>
          </g>
        )}
        {shown && at !== null && (
          <g>
            {!daily && <line className="cross" x1={x(at)} x2={x(at)} y1={TOP} y2={H - BOTTOM} />}
            {!daily && <circle className="dot" cx={x(at)} cy={y(shown.value)} r={4} />}
          </g>
        )}
      </svg>
      {shown && at !== null && (
        <div className="tip" style={{ left: Math.min(Math.max(x(at), 80), width - 80), top: 0 }}>
          {short(shown.ts)} ({DAYS[dow(shown.ts)]}){!daily && ` ${shown.ts.slice(11, 16)}`} <b>{shown.value.toLocaleString(undefined, { maximumFractionDigits: daily ? 0 : 1 })} {unit}</b>
        </div>
      )}
    </div>
  );
}
