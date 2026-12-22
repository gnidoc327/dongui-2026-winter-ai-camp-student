// 챗봇이 부를 수 있는 도구. LLM 은 "어느 도구를, 어떤 날짜로" 부를지만 고르고, DB 를 읽는 일은 여기 코드가 한다.
// LLM 이 SQL 을 쓰게 하지 않는다. 도구를 늘리려면 power.ts 에 조회 함수를 만들고 여기에 하나 더 적는다.
import "server-only";
import { jsonSchema, tool } from "ai";
import { addDays, isDay, type Period } from "./dates";
import { getDailyUsage, getPeriod, getUsage } from "./power";

const inputSchema = jsonSchema<Period>({
  type: "object",
  properties: {
    start: { type: "string", description: "첫날 YYYY-MM-DD" },
    end: { type: "string", description: "마지막 날 YYYY-MM-DD (이날도 들어간다. 하루만 볼 때는 start 와 같게)" },
  },
  required: ["start", "end"],
  additionalProperties: false,
});

/** 도구가 LLM 과 화면에 그대로 보여 줄 오류 */
export class ToolProblem extends Error {}

// LLM 이 준 날짜는 그대로 믿지 않고 확인한다. 데이터가 있는 기간과 겹치는 만큼만 읽는다.
async function clip({ start, end }: Period): Promise<Period> {
  if (!isDay(start) || !isDay(end) || start > end) throw new ToolProblem("날짜는 YYYY-MM-DD 로, 첫날이 마지막 날보다 앞이어야 합니다");
  const has = await getPeriod().catch(() => { throw new ToolProblem("DB에서 사용량을 읽지 못했습니다. /check 화면의 DB 칸을 먼저 확인하세요"); });
  if (end < has.start || start > has.end) throw new ToolProblem(`그 기간에는 데이터가 없습니다. 데이터는 ${has.start} ~ ${has.end} 에만 있습니다`);
  return { start: start < has.start ? has.start : start, end: end > has.end ? has.end : end };
}

export async function usageByEquipment(asked: Period) {
  const p = await clip(asked);
  const { byEquipment } = await getUsage(p.start, addDays(p.end, 1));
  return { 읽은기간: `${p.start} ~ ${p.end}`, 자료: byEquipment.map((e) => ({ 설비: e.equipment, 사용량kWh: e.kwh, 평균kW: e.avg_kw, 역률: e.power_factor })) };
}

export async function usageByDay(asked: Period) {
  const p = await clip(asked);
  const days = await getDailyUsage(p.start, addDays(p.end, 1));
  const 읽은기간 = `${p.start} ~ ${p.end}`;
  if (days.length <= 62) return { 읽은기간, 자료: days.map((d) => ({ 날짜: d.day, 요일: d.dow, 사용량kWh: d.kwh, 최대kW: d.max_kw })) };
  // 두 달이 넘으면 월별로 묶는다. 한 번에 너무 많이 주면 LLM 이 앞부분을 놓친다
  const 자료 = [...new Set(days.map((d) => d.day.slice(0, 7)))].map((month) => {
    const ds = days.filter((d) => d.day.startsWith(month));
    const kwh = ds.reduce((sum, d) => sum + d.kwh, 0);
    return { 월: month, 날수: ds.length, 사용량kWh: Math.round(kwh), 하루평균kWh: Math.round(kwh / ds.length), 최대kW: Math.max(...ds.map((d) => d.max_kw)) };
  });
  return { 읽은기간, 자료 };
}

export const chatTools = {
  usageByEquipment: tool({ description: "기간 안의 설비별 사용량(kWh), 평균 전력(kW), 역률(%). 많이 쓴 설비부터. 달끼리 견주려면 달마다 한 번씩 부른다", inputSchema, execute: usageByEquipment }),
  usageByDay: tool({ description: "공장 전체의 날짜별 사용량(kWh)과 그날의 최대 전력(kW). 추세나 평소와 다른 날을 찾을 때. 62일이 넘으면 월별로 묶어 준다", inputSchema, execute: usageByDay }),
};
