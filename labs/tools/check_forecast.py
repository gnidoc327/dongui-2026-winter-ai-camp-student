"""예측 모델 품질 점검 (Kiro Hook 실습용).

    uv run python tools/check_forecast.py           # 기준: MAE 7kW 이하면 통과
    uv run python tools/check_forecast.py --max 5.5     # 기준을 낮추면 지금 모델(5.60kW)은 실패

2-4 노트북과 같은 방식(단, 공휴일 피처는 빼고 시각·요일·지난 값만)으로 공장 전체 전력을 예측해, 4월 평균 오차(MAE)가 기준을 넘으면 실패(종료 코드 1)한다.
결과는 화면에 찍고 labs/forecast_check.log 에도 한 줄씩 남긴다. Kiro Hook이 돌린 결과는 채팅에 '1 hook triggered'로만 보여서,
무엇이 나왔는지는 이 파일의 마지막 줄로 확인한다.
"""
import argparse
import sys
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pandas as pd  # noqa: E402
from sklearn.ensemble import HistGradientBoostingRegressor  # noqa: E402
from sklearn.metrics import mean_absolute_error  # noqa: E402

from common.data import load_power  # noqa: E402

FEATURES = ["hour", "dow", "lag_24", "lag_168", "roll_24"]
LOG = Path(__file__).resolve().parent.parent / "forecast_check.log"   # labs/forecast_check.log


def record(line: str) -> None:
    """결과 한 줄을 기록 파일 끝에 덧붙인다 (Hook이 돌렸을 때도 결과를 볼 수 있게)."""
    try:
        with LOG.open("a", encoding="utf-8") as f:
            f.write(f"{datetime.now():%Y-%m-%d %H:%M:%S} {line}\n")
    except OSError:
        pass


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--max", type=float, default=7.0, help="허용하는 최대 MAE(kW)")
    args = ap.parse_args()

    h = load_power("1h")
    d = h.groupby("ts").active_kw.sum().rename("y").to_frame()
    d["hour"], d["dow"] = d.index.hour, d.index.day_of_week
    d["lag_24"], d["lag_168"] = d.y.shift(24), d.y.shift(168)
    d["roll_24"] = d.y.shift(1).rolling(24).mean()
    d = d.dropna()
    train, test = d[d.index < "2025-04-01"], d[d.index >= "2025-04-01"]
    model = HistGradientBoostingRegressor(max_iter=300, learning_rate=0.05, random_state=0)
    model.fit(train[FEATURES], train.y)
    mae = mean_absolute_error(test.y, model.predict(test[FEATURES]))
    if mae > args.max:
        line = f"[실패] 4월 예측 MAE {mae:.2f}kW > 기준 {args.max}kW. 피처나 모델을 점검하세요."
        record(line)
        print(line, file=sys.stderr)
        return 1
    line = f"[통과] 4월 예측 MAE {mae:.2f}kW (기준 {args.max}kW 이하)"
    record(line)
    print(line)
    return 0


if __name__ == "__main__":
    sys.exit(main())
