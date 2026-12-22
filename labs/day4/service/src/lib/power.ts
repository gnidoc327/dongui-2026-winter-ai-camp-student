// 공장 전력 데이터 조회 함수. 화면·API·챗봇이 모두 이 함수들을 쓴다.
import { pool } from "./db";

export type HourlyPoint = { ts: string; total_kw: number };
export type EquipmentSummary = { equipment: string; kwh: number; avg_kw: number; power_factor: number };

/** 기간 [start, end) 의 공장 전체 시간별 전력과 설비별 합계 */
export async function getUsage(start: string, end: string) {
  const hourly = await pool.query<HourlyPoint>(
    `SELECT to_char(ts, 'YYYY-MM-DD"T"HH24:MI') AS ts, round(total_kw::numeric, 2)::float AS total_kw
       FROM factory_hourly WHERE ts >= $1 AND ts < $2 ORDER BY ts`,
    [start, end],
  );
  const byEquipment = await pool.query<EquipmentSummary>(
    `SELECT e.equipment,
            round(sum(p.energy_kwh)::numeric, 1)::float   AS kwh,
            round(avg(p.active_kw)::numeric, 2)::float    AS avg_kw,
            round(avg(p.power_factor)::numeric, 1)::float AS power_factor
       FROM power_hourly p JOIN equipment e USING (equipment_id)
      WHERE p.ts >= $1 AND p.ts < $2
      GROUP BY e.equipment ORDER BY kwh DESC`,
    [start, end],
  );
  return { start, end, hourly: hourly.rows, byEquipment: byEquipment.rows };
}

/** 데이터가 있는 첫날과 마지막 날. 마지막 날이 하루를 다 채우지 못했으면(23시 값이 없으면) 그 전날까지로 본다 */
export async function getPeriod() {
  const { rows } = await pool.query<{ start: string; end: string }>(
    `SELECT to_char(min(ts), 'YYYY-MM-DD') AS start,
            to_char(max(ts) - interval '23 hours', 'YYYY-MM-DD') AS end FROM factory_hourly`,
  );
  if (!rows[0]?.start) throw new Error("표는 있지만 데이터가 없습니다"); // 데이터를 아직 넣지 않은 DB
  return rows[0];
}

/** 기간 [start, end) 의 공장 전체 날짜별 사용량과 최대 전력 */
export async function getDailyUsage(start: string, end: string) {
  const { rows } = await pool.query<{ day: string; dow: string; kwh: number; max_kw: number }>(
    `SELECT to_char(ts, 'YYYY-MM-DD') AS day,
            (ARRAY['일','월','화','수','목','금','토'])[extract(dow FROM min(ts))::int + 1] AS dow,
            round(sum(total_kw)::numeric, 1)::float AS kwh,      -- 1시간 평균 kW 를 더하면 그날의 kWh
            round(max(total_kw)::numeric, 1)::float AS max_kw
       FROM factory_hourly WHERE ts >= $1 AND ts < $2 GROUP BY 1 ORDER BY 1`,
    [start, end],
  );
  return rows;
}

/** 예측 모델(Lambda)에 넣을 피처: 시각, 요일, 어제·지난주 같은 시각, 직전 24시간 평균 */
export async function getFeatures(ts: string) {
  const { rows } = await pool.query(
    `SELECT extract(hour FROM $1::timestamp)::int AS hour,
            ((extract(isodow FROM $1::timestamp)::int + 6) % 7) AS dow,   -- 월=0 ... 일=6 (학습과 같게)
            (SELECT total_kw FROM factory_hourly WHERE ts = $1::timestamp - interval '24 hours')  AS lag_24,
            (SELECT total_kw FROM factory_hourly WHERE ts = $1::timestamp - interval '168 hours') AS lag_168,
            (SELECT avg(total_kw) FROM factory_hourly
              WHERE ts >= $1::timestamp - interval '24 hours' AND ts < $1::timestamp)           AS roll_24,
            (SELECT total_kw FROM factory_hourly WHERE ts = $1::timestamp)                       AS actual`,
    [ts],
  );
  const r = rows[0];
  const features = { hour: r.hour, dow: r.dow, lag_24: r.lag_24, lag_168: r.lag_168, roll_24: r.roll_24 };
  return { features, actual: r.actual as number | null };
}

/** 가장 최근 데이터 시각 (데이터 기간의 끝) */
export async function getLatestTs() {
  const { rows } = await pool.query(`SELECT to_char(max(ts), 'YYYY-MM-DD"T"HH24:MI') AS ts FROM power_hourly`);
  return rows[0].ts as string;
}
