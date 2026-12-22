// 날짜 계산 (화면과 서버가 같이 쓴다). 날짜는 "2025-04-07" 같은 글자로 다룬다.
export type Period = { start: string; end: string }; // end 도 들어간다

export const isDay = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
export const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86400_000).toISOString().slice(0, 10);

/** month 달 앞의 같은 날. 그 달에 없는 날이면 그 달의 마지막 날 (3월 31일의 한 달 앞 → 2월 28일) */
function monthsBefore(day: string, month: number) {
  const d = new Date(Date.parse(day));
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - month, Math.min(d.getUTCDate(), last))).toISOString().slice(0, 10);
}

/** 한 번에 고르는 기간. 데이터의 마지막 날을 기준으로 거꾸로 세고, 데이터가 그만큼 있는 것만 돌려준다 */
export function periodChoices(has: Period): { name: string; period: Period }[] {
  const back = [
    { name: "1주", start: addDays(has.end, -6) },
    ...[[1, "1개월"], [3, "3개월"], [6, "6개월"], [12, "1년"]].map(([n, name]) => ({ name: String(name), start: addDays(monthsBefore(has.end, Number(n)), 1) })),
  ].filter((c) => c.start >= has.start).map((c) => ({ name: c.name, period: { start: c.start, end: has.end } }));
  const years = [];
  for (let y = Number(has.end.slice(0, 4)); y >= Number(has.start.slice(0, 4)) && years.length < 3; y--) {
    const [first, last] = [`${y}-01-01`, `${y}-12-31`];
    years.push({ name: `${y}년`, period: { start: first < has.start ? has.start : first, end: last > has.end ? has.end : last } });
  }
  return [...back, ...(years.length > 1 ? years : []), { name: "전체", period: has }];
}
