"""전기요금(시간대별)과 탄소배출 계산.

⚠️ 아래 단가와 배출계수는 **수업용 예시 값**입니다. 실제 청구서와 다를 수 있습니다.
   - 요금: 산업용(을) 고압A 선택Ⅱ의 시간대별 단가를 정리한 공개 자료(2026년 기준 정리) 값을 겨울·봄에 단순 적용
   - 배출계수: 국가 전력 배출계수 예시 값
   실제 값으로 바꾸려면 이 파일의 숫자만 고치면 모든 실습에 반영됩니다.

수업에서 단순하게 한 것 (실제 청구서와 달라지는 까닭)
   - 전력량요금(kWh × 시간대 단가)만 계산합니다. 기본요금(BASE_KRW_PER_KW × 요금적용전력: 최근 1년 겨울·여름과 이번 달의 15분 평균 kW 가운데 최고값), 역률에 따른 조정, 부가세는 더하지 않습니다.
   - 주말·공휴일도 평일과 같은 시간대로 계산합니다.
   - 시간대는 수업 데이터 기간(2024년 12월 ~ 2025년 4월)의 것입니다. 2026년 4월 16일부터 산업용(을)은
     봄·여름·가을의 최대부하가 저녁 쪽으로 옮겨 갔습니다. 요즘 데이터에 쓰려면 한전의 지금 요금표를 보고
     RATE·BLOCKS를 바꿔야 합니다.
   - 계절은 겨울(11~2월)과 그 밖, 두 가지뿐입니다. 여름(6~8월)도 봄 단가·봄 시간대로 계산되므로,
     수업 데이터(12~4월) 밖의 기간에 쓰려면 RATE·BLOCKS·season()에 여름을 추가해야 합니다.

    from common.tariff import add_cost
    df = add_cost(load_power("1h"))   # load_type, rate_krw, cost_krw, co2_kg 열이 붙음
"""
from __future__ import annotations

import pandas as pd

# 원/kWh — 겨울(11~2월), 봄(3~5월. 겨울이 아닌 달은 모두 이 단가로 계산). 수업용 예시
RATE = {
    "winter": {"경부하": 123.0, "중간부하": 164.0, "최대부하": 204.6},
    "spring": {"경부하": 101.0, "중간부하": 127.0, "최대부하": 156.0},
}
BASE_KRW_PER_KW = 8320  # 기본요금 원/kW (요금적용전력 기준, 월). add_cost는 쓰지 않음 — 2-2 '더 해 보기'에서 직접 더해 본다
CO2_KG_PER_KWH = 0.4594  # 수업용 예시 배출계수 (tCO2/MWh = kgCO2/kWh)

# 시간대 구분 (시 단위, [시작, 끝))
BLOCKS = {
    "winter": {"최대부하": [(9, 12), (16, 19)], "중간부하": [(8, 9), (12, 16), (19, 22)]},
    "spring": {"최대부하": [(11, 12), (13, 18)], "중간부하": [(8, 11), (12, 13), (18, 22)]},
}


def season(ts: pd.Series) -> pd.Series:
    return ts.dt.month.map(lambda m: "winter" if m in (11, 12, 1, 2) else "spring")


def load_type(ts: pd.Series) -> pd.Series:
    """각 시각의 부하 구분(경부하·중간부하·최대부하). 주말·공휴일 구분은 수업에서 생략."""
    hours = ts.dt.hour
    seasons = season(ts)
    out = pd.Series("경부하", index=ts.index)
    for s, blocks in BLOCKS.items():
        for name, ranges in blocks.items():
            for a, b in ranges:
                out[(seasons == s) & (hours >= a) & (hours < b)] = name
    return out


def add_cost(df: pd.DataFrame) -> pd.DataFrame:
    """energy_kwh 열이 있는 데이터에 요금·탄소 열을 붙인다."""
    out = df.copy()
    out["load_type"] = load_type(out.ts)
    s = season(out.ts)
    out["rate_krw"] = [RATE[a][b] for a, b in zip(s, out.load_type)]
    out["cost_krw"] = out.energy_kwh * out.rate_krw
    out["co2_kg"] = out.energy_kwh * CO2_KG_PER_KWH
    return out
