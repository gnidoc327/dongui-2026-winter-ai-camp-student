// 날짜 계산 (화면과 서버가 같이 쓴다). 날짜는 "2025-04-07" 같은 글자로 다룬다.
export type Period = { start: string; end: string }; // end 도 들어간다

export const isDay = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
export const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86400_000).toISOString().slice(0, 10);
