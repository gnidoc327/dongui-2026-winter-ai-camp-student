"use client";
// 화면 계층: 고른 기간을 그래프와 챗봇이 함께 쓴다. 그래서 기간은 두 칸의 바깥인 여기에 둔다.
import { useEffect, useState } from "react";
import type { Period } from "@/lib/dates";
import ChatPanel from "./ChatPanel";
import PredictPanel from "./PredictPanel";
import UsagePanel from "./UsagePanel";

export default function Dashboard() {
  const [period, setPeriod] = useState<Period>({ start: "2025-04-07", end: "2025-04-13" });
  const [range, setRange] = useState<Period | null>(null); // 데이터가 있는 기간

  useEffect(() => {
    fetch("/api/period").then((r) => (r.ok ? r.json() : null)).then(setRange).catch(() => setRange(null));
  }, []);

  return (
    <div className="grid">
      <div>
        <UsagePanel period={period} range={range} onChange={setPeriod} />
        <PredictPanel range={range} />
      </div>
      <ChatPanel period={period} />
    </div>
  );
}
