"""빈 화면에서 시작하기 (Streamlit): 설비와 기간을 골라 하루 사용량을 보는 가장 작은 앱.   켜기: bash run.sh"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))   # common 폴더를 찾게

import streamlit as st  # noqa: E402

from common.data import load_power  # noqa: E402
from common.tariff import add_cost  # noqa: E402

st.set_page_config(page_title="우리 팀 서비스", layout="wide")


@st.cache_data
def daily():
    """설비별 하루 사용량과 요금. 한 번 계산하면 기억해 둔다."""
    hour = add_cost(load_power("1h"))   # 실제 데이터로 보려면 load_power("1h", source="daton")
    day = hour.assign(날짜=hour.ts.dt.date).groupby(["날짜", "equipment"], as_index=False)[["energy_kwh", "cost_krw"]].sum()
    return day.rename(columns={"equipment": "설비", "energy_kwh": "사용량(kWh)", "cost_krw": "요금(원)"})


st.title("우리 팀 서비스")
st.caption("여기를 우리 주제로 바꿉니다. 고칠 파일은 app/app.py 입니다.")

data = daily()
left, right = st.columns(2)
names = left.multiselect("설비", sorted(data["설비"].unique()), default=sorted(data["설비"].unique())[:3])
period = right.date_input("기간", (data["날짜"].max().replace(day=1), data["날짜"].max()), min_value=data["날짜"].min(), max_value=data["날짜"].max())

if not names or len(period) != 2:
    st.info("설비를 하나 이상 고르고, 기간의 시작과 끝을 모두 고릅니다.")
    st.stop()

picked = data[data["설비"].isin(names) & data["날짜"].between(*period)]
a, b, c = st.columns(3)
a.metric("사용량", f"{picked['사용량(kWh)'].sum():,.0f} kWh")
b.metric("요금", f"{picked['요금(원)'].sum() / 1e4:,.0f}만 원")
c.metric("날짜 수", f"{picked['날짜'].nunique()}일")
st.line_chart(picked, x="날짜", y="사용량(kWh)", color="설비")
st.dataframe(picked.groupby("설비")[["사용량(kWh)", "요금(원)"]].sum().round(0).sort_values("사용량(kWh)", ascending=False))
st.caption("요금 단가는 수업용 예시 값입니다.")
