"""사람이 '정상 작업'이라고 알려 준 기록. 파일이 둘이다.

  data/fake/power_learned.json   지금의 기준: 설비마다 배워서 넓힌 한계와, 작업 중인 설비. 리포트 담당(report.py)도 이것을 읽는다
  data/fake/power_work.csv       지나간 작업들. 한 줄이 하나다. 뒤의 다섯 칸은 그 작업이 끝난 뒤의 넓힌 한계이고, 비어 있으면 처음 기준이다

쌓인 값을 다시 탐지기에 넣어 볼 때(app.py를 다시 켤 때, score.py로 채점할 때) 그 시각의 기준까지 똑같이 되살아난다.
"""
from __future__ import annotations

import csv
import json
from collections import deque
from datetime import datetime
from pathlib import Path

from detect import Detector

KINDS = ["voltage_high", "voltage_low", "current_high", "current_low", "power_factor"]
COLUMNS = ["equipment_id", "equipment", "start", "end", "ended_by", *KINDS]
ENDED = {"learned": "배움", "end": "새로 배운 것 없음", "danger": "안전 한계를 넘음", "forget": "처음 기준으로"}


class Works:
    def __init__(self, folder: Path):
        self.path, self.now, self.rows = folder / "power_work.csv", folder / "power_learned.json", []
        if self.path.exists():
            with open(self.path, encoding="utf-8-sig", newline="") as f:
                self.rows = [{"id": int(r["equipment_id"]), "start": datetime.fromisoformat(r["start"]), "end": datetime.fromisoformat(r["end"]),
                              "limits": {k: float(r[k]) for k in KINDS if r[k]}} for r in csv.DictReader(f)]
        for eid, w in self.saved()["works"].items():        # 아직 안 끝난 작업
            self.rows.append({"id": int(eid), "start": datetime.fromisoformat(w["since"]), "end": datetime.max, "limits": {}})
        self.rows, self.going = deque(sorted(self.rows, key=lambda r: r["start"])), []       # 아직 시작 안 한 것, 시작하고 안 끝난 것

    def saved(self) -> dict:
        return json.loads(self.now.read_text(encoding="utf-8")) if self.now.exists() else {"learned": {}, "works": {}}

    def keep(self, detector: Detector, names: dict[int, str]) -> None:
        """탐지기가 새로 배운 것과 지금의 기준을 적는다."""
        ended = [n for n in detector.news if n["what"] != "start"]
        if ended:
            new = not self.path.exists()
            with open(self.path, "a", encoding="utf-8-sig" if new else "utf-8", newline="") as f:
                w = csv.writer(f)
                if new:
                    w.writerow(COLUMNS)
                for n in ended:
                    limits = detector.learned.get(n["id"], {})
                    w.writerow([n["id"], names[n["id"]], n["since"], n["at"], ENDED[n["what"]], *(limits.get(k, "") for k in KINDS)])
        spare = self.now.with_suffix(".tmp")                # 읽는 쪽이 쓰다 만 것을 보지 않게 다 쓴 다음 바꿔치기한다
        spare.write_text(json.dumps(detector.save()), encoding="utf-8")
        spare.replace(self.now)

    def replay(self, detector: Detector, ts: datetime) -> None:
        """ts의 값을 다시 넣기 전에, 그때까지 시작하고 끝난 작업을 탐지기에 알린다."""
        begun = []
        while self.rows and self.rows[0]["start"] < ts:
            begun.append(self.rows.popleft())
        for r in self.going + begun:
            if r["end"] < ts:
                detector.works.pop(r["id"], None)
                detector.learned[r["id"]] = r["limits"]
            elif r not in self.going:                       # 이번에 시작한 것
                detector.quiet(r["id"], r["start"])
        self.going = [r for r in self.going + begun if r["end"] >= ts]      # 끝난 것은 다시 보지 않는다. 기록이 수만 줄이어도 바로 켜진다
