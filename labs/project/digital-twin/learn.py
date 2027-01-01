"""실제 5초 데이터에서 '전력 값이 나오는 규칙'을 배워 data/fake/power_profile.json 에 적는다. 실제 데이터가 있는 실습 서버에서만 된다.

    uv run python project/digital-twin/learn.py      # 10초쯤

732MB 파일을 통째로 열지 않고 한 덩어리(약 12만 줄)씩 읽는다.
안 돌려도 된다. 이것으로 배워 둔 규칙이 profile.json 에 있다. 다시 배우면 그때부터 app.py는 새로 배운 것을 쓴다.
"""
from __future__ import annotations

import json
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from statistics import median

import numpy as np
import pyarrow.parquet as pq

from place import HERE, LEARNED, ROOT

FILE = "data/raw/power/power_5s_full.parquet"
RAW = next((p / FILE for p in HERE.parents if (p / FILE).is_file()), ROOT / FILE)       # 팀 저장소에서는 몇 칸 위의 labs/data 를 읽는다

V = ["voltageR", "voltageS", "voltageT"]
I = ["currentR", "currentS", "currentT"]
COLS = ["equipment_id", "equipment", "ts", *V, *I, "active_kw", "power_factor", "reactive_kvar", "accum_kwh"]


def moments(x: np.ndarray) -> np.ndarray:
    """나중에 더하기만 하면 전체 평균과 분산이 나오는 세 숫자."""
    return np.array([x.size, x.sum(), (x * x).sum()])


def mean_var(m: np.ndarray) -> tuple[float, float]:
    mean = m[1] / m[0]
    return float(mean), float(m[2] / m[0] - mean * mean)


def usual_band(meta, name: str) -> tuple[float, float]:
    """평소 범위. 설비마다 최솟값·최댓값을 구해 가운데 값을 쓴다. 이상이 섞인 설비가 몇 대 있어도 흔들리지 않는다."""
    lo, hi = defaultdict(list), defaultdict(list)
    for g in range(meta.num_row_groups):
        rg = meta.row_group(g)
        ids, st = rg.column(0).statistics, rg.column(COLS.index(name)).statistics
        if ids.min == ids.max:          # 설비 하나만 든 덩어리
            lo[ids.min].append(st.min)
            hi[ids.min].append(st.max)
    return median(min(x) for x in lo.values()), median(max(x) for x in hi.values())


def scan(group: int, v_low: float, pf_low: float) -> list[dict]:
    """덩어리 하나를 읽어 설비별로 더할 수 있는 숫자만 남긴다."""
    t = pq.ParquetFile(RAW).read_row_group(group)
    a = {c: t[c].to_numpy() for c in COLS if c != "equipment"}
    names = t["equipment"]
    out = []
    for eid in np.unique(a["equipment_id"]):
        w = np.flatnonzero(a["equipment_id"] == eid)
        s = slice(w[0], w[-1] + 1)      # 설비, 시각 순서로 정렬되어 있다
        volt = np.stack([a[c][s] for c in V], 1)
        amp = np.stack([a[c][s] for c in I], 1)
        kw, pf = a["active_kw"][s], a["power_factor"][s]
        sag, bad_pf = (volt < v_low).any(1), pf < pf_low
        out.append(dict(
            id=int(eid), name=names[int(w[0])].as_py(), n=kw.size,
            first=a["ts"][s][0], last=a["ts"][s][-1], last_kwh=float(a["accum_kwh"][s][-1]),
            kw=(float(kw.min()), float(kw.max())),
            ratio=float(np.median(kw * 1000 / (volt * amp).mean(1))),
            kvar=(float((a["reactive_kvar"][s] / kw).min()), float((a["reactive_kvar"][s] / kw).max())),
            v_ok=moments(volt[~sag]), v_sag=moments(volt[sag]), sag=int(sag.sum()),
            pf_ok=moments(pf[~bad_pf]), pf_bad=moments(pf[bad_pf]), bad_pf=int(bad_pf.sum())))
    return out


def phase_range(m: np.ndarray) -> list[float]:
    """역률은 세 가닥 평균만 남아 있다. 고르게 퍼진 값 셋의 평균은 표준편차가 폭의 1/6이라, 거꾸로 폭을 구한다."""
    mean, var = mean_var(m)
    half = 3 * var ** 0.5
    return [round(mean - half, 1), round(mean + half, 1)]


def learn() -> dict:
    meta = pq.ParquetFile(RAW).metadata
    v_lo, v_hi = usual_band(meta, "voltageR")
    i_lo, i_hi = usual_band(meta, "currentR")
    pf_lo = np.floor(usual_band(meta, "power_factor")[0])

    with ThreadPoolExecutor(4) as pool:
        parts = [p for ps in pool.map(lambda g: scan(g, v_lo, pf_lo), range(meta.num_row_groups)) for p in ps]
    by_id = defaultdict(list)
    for p in parts:
        by_id[p["id"]].append(p)

    pf_ok = phase_range(sum(p["pf_ok"] for p in parts))
    equipment = []
    for eid, ps in sorted(by_id.items()):
        n = sum(p["n"] for p in ps)
        fault = None
        sag, bad = sum(p["sag"] for p in ps), sum(p["bad_pf"] for p in ps)
        if sag:         # 전압 강하: 평소 전압에서 얼마를 뺀 값인지 평균과 흩어짐으로 되짚는다
            ok, low = mean_var(sum(p["v_ok"] for p in ps)), mean_var(sum(p["v_sag"] for p in ps))
            drop, half = ok[0] - low[0], (12 * (low[1] - ok[1])) ** 0.5 / 2
            fault = {"kind": "voltage", "rate": round(sag / n, 5), "drop": [round(drop - half, 1), round(drop + half, 1)]}
        elif bad:       # 역률 저하
            fault = {"kind": "power_factor", "rate": round(bad / n, 5), "range": phase_range(sum(p["pf_bad"] for p in ps))}
        equipment.append({"id": eid, "name": ps[0]["name"], "last_kwh": max(p["last_kwh"] for p in ps), "fault": fault})

    return {
        "source": FILE, "rows": meta.num_rows,
        "start": str(min(p["first"] for p in parts))[:19], "end": str(max(p["last"] for p in parts))[:19],
        "voltage": [round(v_lo, 1), round(v_hi, 1)], "current": [round(i_lo, 1), round(i_hi, 1)], "power_factor": pf_ok,
        "kw_per_kva": round(median(p["ratio"] for p in parts), 3),
        "kvar_per_kw": [round(min(p["kvar"][0] for p in parts), 2), round(max(p["kvar"][1] for p in parts), 2)],
        "kw": [round(min(p["kw"][0] for p in parts), 3), round(max(p["kw"][1] for p in parts), 3)],
        "equipment": equipment,
    }


if __name__ == "__main__":
    if not RAW.is_file():
        raise SystemExit(f"{RAW} 가 없습니다. 실제 5초 데이터가 있어야 규칙을 배울 수 있습니다.")
    profile = learn()
    LEARNED.parent.mkdir(parents=True, exist_ok=True)
    LEARNED.write_text(json.dumps(profile, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{profile['rows']:,}줄에서 배운 규칙을 {LEARNED} 에 적었습니다.")
