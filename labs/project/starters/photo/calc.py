"""공장 사진을 숫자로 바꾸고, 불량을 골라내는 모델을 학습하고, 시험한다. 화면은 app.py 에 있다.

사진 한 장을 가로세로 16칸으로 나눠 칸마다 밝기와 테두리의 세기를 잰다. 그 숫자로 불량인지 맞힌다.
GPU 없이 몇 초면 된다. 더 잘 맞히려면 이 파일의 feature() 를 사전학습 모델로 바꾼다.
"""
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path

import numpy as np
import pandas as pd
from PIL import Image
from sklearn.ensemble import ExtraTreesClassifier
from sklearn.model_selection import StratifiedGroupKFold

from common.data import DATA

SETS = {"두부": "tofu_daton", "다이캐스팅 g2": "diecasting_daton/g2", "다이캐스팅 vw": "diecasting_daton/vw"}
MIXED, UNSEEN = "섞어서 나누기", "처음 보는 묶음으로 시험하기"


def photos(name: str) -> pd.DataFrame:
    """사진 목록. 칸: path, ng(불량인가), bundle(함께 찍은 묶음), part(같은 부품), camera(찍은 자리)"""
    root = DATA / SETS[name]
    paths = sorted(p for p in root.rglob("*") if p.suffix.lower() in (".jpg", ".jpeg", ".png"))
    if not paths:
        raise FileNotFoundError(f"{root} 에 사진이 없습니다. 실습 서버에서만 됩니다.")
    rows, order = [], {}
    for p in paths:
        kind = p.relative_to(root).parts                    # 두부: NG/12.jpg   다이캐스팅: dataset_날짜/NG/1/시각.jpg
        if len(kind) == 2:
            rows.append((str(p), kind[0] == "NG", "두부", p.stem, 0))
        elif len(kind) == 4 and kind[2].isdigit():
            order[p.parent] = order.get(p.parent, -1) + 1   # 다섯 자리에서 찍은 같은 차례의 사진은 같은 부품이다
            rows.append((str(p), kind[1] == "NG", kind[0], f"{kind[0]}-{kind[1]}-{order[p.parent]}", int(kind[2])))
    return pd.DataFrame(rows, columns=["path", "ng", "bundle", "part", "camera"])


def feature(path: str) -> np.ndarray:
    """사진 한 장을 숫자 1,024개로. 16 x 16 칸마다 평균 밝기, 밝기의 흩어짐, 테두리 평균, 테두리 최댓값."""
    a = np.asarray(Image.open(path).convert("L").resize((128, 128)), dtype=np.float32) / 255
    dy, dx = np.gradient(a)
    cells = lambda m: m.reshape(16, 8, 16, 8).transpose(0, 2, 1, 3).reshape(256, -1)   # noqa: E731
    light, edge = cells(a), cells(np.hypot(dx, dy))
    return np.concatenate([light.mean(1), light.std(1), edge.mean(1), edge.max(1)])


@lru_cache(maxsize=3)
def load(name: str) -> tuple[pd.DataFrame, np.ndarray]:
    """사진 목록과 숫자로 바꾼 것. 처음 한 번만 몇 초 걸리고 기억해 둔다."""
    table = photos(name)
    with ProcessPoolExecutor() as pool:
        numbers = np.stack(list(pool.map(feature, table.path, chunksize=32)))
    return table, np.c_[numbers, np.eye(6)[table.camera]]


def model() -> ExtraTreesClassifier:
    return ExtraTreesClassifier(300, class_weight="balanced_subsample", min_samples_leaf=2, n_jobs=-1, random_state=0)


def bundles(name: str) -> list[str]:
    """처음 보는 묶음으로 시험할 때 고를 수 있는 묶음. 두부는 하나뿐이라 비어 있다."""
    names = sorted(p.name for p in (DATA / SETS[name]).glob("dataset_*"))
    return names if len(names) > 1 else []


def score(name: str, how: str = MIXED, bundle: str | None = None) -> pd.DataFrame:
    """사진마다 불량일 것 같은 정도(0~1)를 매긴다. 학습에 쓴 사진은 절대 시험에 쓰지 않는다."""
    table, x = load(name)
    y = table.ng.to_numpy()
    if how == UNSEEN and bundle in bundles(name):
        test = (table.bundle == bundle).to_numpy()
        out = table[test].copy()
        out["score"] = model().fit(x[~test], y[~test]).predict_proba(x[test])[:, 1]
        return out
    out = table.copy()
    out["score"] = 0.0
    for a, b in StratifiedGroupKFold(4, shuffle=True, random_state=0).split(x, y, table.part):   # 같은 부품은 한쪽에만
        out.iloc[b, out.columns.get_loc("score")] = model().fit(x[a], y[a]).predict_proba(x[b])[:, 1]
    return out


def judge(scored: pd.DataFrame, false_alarm: float) -> dict:
    """양품을 불량으로 잘못 보는 비율이 false_alarm 이 되는 선을 긋고, 그때 불량을 얼마나 찾는지 센다."""
    line = float(np.quantile(scored.score[~scored.ng], 1 - false_alarm))
    said = scored.score > line
    return {"line": line, "found": int((said & scored.ng).sum()), "missed": scored[~said & scored.ng].sort_values("score"),
            "false": scored[said & ~scored.ng].sort_values("score", ascending=False), "ng": int(scored.ng.sum()), "ok": int((~scored.ng).sum()),
            "path_said": dict(zip(scored.path, said))}


def names(rows: pd.DataFrame, limit: int = 8) -> list[tuple[str, str]]:
    """그림판에 보여 줄 (사진, 설명)"""
    return [(r.path, f"{Path(r.path).stem}  불량 점수 {r.score:.2f}") for r in rows.head(limit).itertuples()]
