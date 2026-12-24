"""예제 07의 에이전트들이 쓰는 도구. 숫자는 모두 여기(코드)에서 계산하고, LLM은 고르고 읽고 말하기만 한다."""
import re
from pathlib import Path

from common import agents as A
from common.data import load_production
from common.tariff import RATE

DOCS = Path(__file__).resolve().parents[2] / "data" / "docs"


def _month(month: str):
    h = A._hourly()
    d = h[(h.ts.dt.strftime("%Y-%m") == str(month)) & (h.ts < "2025-04-30")]   # 마지막 날은 몇 시간뿐이라 뺀다
    if d.empty:
        raise ValueError(f"{month} 데이터가 없습니다. 2024-12 ~ 2025-04 가운데 YYYY-MM 으로 넣으세요.")
    return d


def month_summary(month: str) -> dict:
    """한 달(YYYY-MM) 공장 전체 사용량(kWh)과 요금(원), 요금이 큰 설비 5개와 그 설비의 최대부하(가장 비싼 시간대) 요금 비중(%)."""
    d = _month(month)
    cost = d.groupby("equipment").cost_krw.sum().nlargest(5)
    peak = d[d.load_type == "최대부하"].groupby("equipment").cost_krw.sum()
    return {"전체_kwh": int(d.energy_kwh.sum()), "전체_요금": int(d.cost_krw.sum()),
            "요금_상위": [{"설비": e, "요금": int(c), "최대부하_비중": round(float(peak[e] / c * 100), 1)} for e, c in cost.items()]}


def shift_saving(month: str, equipment: str, percent: int = 30) -> dict:
    """설비 하나가 최대부하 시간대에 쓰는 전기의 percent(%)를 경부하(22시~08시)로 옮기면 그 달에 아끼는 요금(원)."""
    A._check_equipment(equipment)
    percent = min(max(float(percent), 0), 100)
    d = _month(month)
    d = d[(d.equipment == equipment) & (d.load_type == "최대부하")]
    rate = RATE["winter" if month[-2:] in ("11", "12", "01", "02") else "spring"]
    kwh = d.energy_kwh.sum() * percent / 100
    return {"설비": equipment, "옮긴_비율": percent, "옮긴_kwh": round(kwh), "아끼는_요금": int(kwh * (rate["최대부하"] - rate["경부하"]))}


def sunday_usage(month: str) -> list:
    """일요일(대부분 쉬는 날)에 쓴 전기가 많은 설비 5개. 꺼도 되는 전기가 있는지 볼 때."""
    d = _month(month)
    d = d[d.dow == 6].groupby("equipment")[["energy_kwh", "cost_krw"]].sum().nlargest(5, "energy_kwh").round(0).astype(int)
    return [{"설비": e, "kwh": int(r.energy_kwh), "요금": int(r.cost_krw)} for e, r in d.iterrows()]


def production_schedule(month: str, equipment: str) -> dict:
    """생산 설비(PM-3, 2호기, 3호기, 4호기, 6호기)의 그 달 가동일 수, 하루 가동 시간, 만든 개수. 밤으로 옮길 여유가 있는지 볼 때."""
    _month(month)   # 달을 잘못 넣었으면 알아볼 수 있는 오류를 낸다
    p = load_production()
    p = p[(p.equipment == equipment) & (p.date.dt.strftime("%Y-%m") == str(month)) & (p.run_hours > 0)]
    if p.empty:
        raise ValueError(f"'{equipment}'의 {month} 생산 기록이 없습니다. 생산 기록은 PM-3, 2호기, 3호기, 4호기, 6호기만 있습니다.")
    return {"제품": p["product"].iloc[0], "가동일": len(p), "하루_가동시간_중앙값": float(p.run_hours.median()),
            "하루에_남는_시간": float(24 - p.run_hours.median()), "만든_개수": int(p.quantity.sum())}


def read_docs(keywords: str) -> list:
    """공장 문서(요금 규정, 설비 매뉴얼, 절감 가이드, 역률 지침)에서 낱말이 많이 겹치는 부분 2곳. 예: "분쇄기 점검 조치"."""
    # Docker(벡터 DB) 없이 돌게 낱말로만 찾는다. 뜻으로 찾으려면 이 도구를 common.agents 의 search_docs 로 바꾼다(노트북 3-3)
    words = [w for w in re.findall(r"[\w()]+", str(keywords)) if len(w) >= 2]   # 모델이 목록(["역률", "조치"])으로 줘도 읽는다
    parts = []
    for f in sorted(DOCS.glob("*.md")):
        for sec in re.split(r"\n(?=## )", f.read_text(encoding="utf-8"))[1:]:
            title = sec.splitlines()[0].lstrip("# ")
            score = sum(sec.count(w) + 3 * title.count(w) for w in words)
            parts.append((score, f"{f.stem} / {title}", sec[:700]))
    hits = [p for p in sorted(parts, key=lambda p: -p[0])[:2] if p[0] > 0]
    if not hits:
        raise ValueError("겹치는 낱말이 없습니다. 설비 이름이나 '역률', '최대부하', '베어링' 같은 낱말로 다시 찾으세요.")
    return [{"출처": s, "내용": t} for _, s, t in hits]
