"""파일을 두는 자리. 실습 폴더(labs)에서 켜도, 팀 저장소의 app/ 에 넣고 켜도 똑같이 돈다.

    값과 기록은 실습 폴더에서는 labs/data/fake/ 에, 팀 저장소에서는 fake/ 에 쌓인다. 다른 곳에 쌓으려면 TWIN_OUT=폴더/power
"""
from __future__ import annotations

import json
import os
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = next(p for p in HERE.parents if (p / "common").is_dir())     # common/ 이 있는 곳. labs 이거나 팀 저장소다
FAKE = ROOT / ("data/fake" if (ROOT / "project").is_dir() else "fake")      # project/ 가 있으면 실습 폴더다
OUT = Path(os.environ.get("TWIN_OUT") or FAKE / "power")            # 5초마다 나온 값
LEARNED = OUT.parent / "power_profile.json"                         # learn.py로 다시 배운 규칙


def profile() -> dict:
    """값을 만드는 규칙. 다시 배운 것이 있으면 그것을, 없으면 함께 들어 있는 것을 쓴다."""
    return json.loads((LEARNED if LEARNED.exists() else HERE / "profile.json").read_text(encoding="utf-8"))
