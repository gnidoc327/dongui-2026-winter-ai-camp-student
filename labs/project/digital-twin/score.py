"""채점. 정답표(사람이 건드리거나 저절로 일으킨 기록)와 탐지기가 울린 경보를 나란히 놓고 견준다.

    uv run python project/digital-twin/score.py                 # 오늘
    uv run python project/digital-twin/score.py 2027-01-06      # 그날

쌓인 파일의 값만 탐지기에 다시 넣는다. 정답표는 경보가 다 나온 뒤에 연다.
app.py도 "건드리고 몇 초 만에 잡았나"를 보여 줄 때 이 파일의 hit()과 grade()를 쓴다.
"""
from __future__ import annotations

import csv
import sys
from bisect import bisect_left, bisect_right
from collections import Counter
from datetime import datetime, timedelta, timezone
from statistics import median

KST = timezone(timedelta(hours=9))
STEP = 5
# 경보의 종류마다, 사람이 무엇을 건드렸을 때 나오는 것인지
CAUSE = {
    "voltage_high": lambda s: s["voltage"] > 0 and "voltage", "voltage_low": lambda s: s["voltage"] < 0 and "voltage",
    "current_high": lambda s: s["load"] > 1 and "load", "current_low": lambda s: s["load"] < 1 and "load",
    "power_factor": lambda s: s["pf"] < 0 and "pf", "stopped": lambda s: s["stop"] and "stop", "stuck": lambda s: s["stuck"] and "stuck",
}
WHAT = {"voltage": "전압", "load": "부하", "pf": "역률", "stop": "멈춤", "stuck": "센서 굳음"}
KIND = {"voltage_high": "전압 상승", "voltage_low": "전압 강하", "current_high": "과전류", "current_low": "전류 부족",
        "power_factor": "역률 저하", "stopped": "멈춤", "stuck": "값이 굳음"}


def touched(s: dict) -> list[str]:
    """이 조작 가운데 값에 드러나는 것들. 멈춘 설비는 '멈춤' 하나로만 울리고, 계측기가 굳으면 나머지가 안 보인다."""
    if s["stop"] and s["stuck"]:        # 먼저 한 것만 보인다. 그것은 앞의 조작에서 이미 셌다
        return []
    if s["stop"] or s["stuck"]:
        return ["stop" if s["stop"] else "stuck"]
    return [k for k, on in (("voltage", s["voltage"]), ("load", s["load"] != 1), ("pf", s["pf"])) if on]


def hit(alarm: dict, done: list[dict], since: datetime | None = None) -> tuple[datetime, dict] | None:
    """이 경보가 본 이상한 값 가운데, 사람이 건드려서 나온 첫 값과 그 조작.
    같은 설비를, 그 값이 나올 때, 그 경보가 울릴 쪽으로 건드리고 있었어야 한다."""
    mine = [a for a in reversed(done) if a["id"] == alarm["id"] and a["start"] and CAUSE[alarm["kind"]](a["set"])]
    for ts in alarm["seen"][bisect_left(alarm["seen"], since) if since else 0:]:
        for a in mine:
            if a["start"] <= ts <= a["end"]:
                return ts, a
    return None


def seconds(ts: datetime, a: dict) -> float:
    """건드린 순간부터 그 값이 나올 때까지."""
    return round(ts.replace(tzinfo=KST).timestamp() - a["clicked"], 1)


def grade(done: list[dict], alarms: list[dict]) -> list[dict]:
    """조작마다 잡았는지, 몇 초 걸렸는지. 세기만 바꿔 이어서 건드린 것은 하나로 센다."""
    trials: list[dict] = []
    for a in sorted((a for a in done if a["start"]), key=lambda a: a["start"]):
        for what in touched(a["set"]):
            t = next((t for t in reversed(trials) if t["id"] == a["id"] and t["what"] == what), None)
            if not t or (a["start"] - t["end"]).total_seconds() > STEP:
                t = {"id": a["id"], "what": what, "start": a["start"], "steps": [], "alarm": None, "secs": None}
                trials.append(t)
            t["end"] = a["end"]
            t["steps"].append(a)
    for t in trials:            # seen은 시각 순서다. 하루 내내 울린 경보도 그 조작 동안의 것만 바로 찾는다
        found = [(ts, alarm["no"], alarm, a) for alarm in alarms if alarm["id"] == t["id"] for ts in alarm["seen"][bisect_left(alarm["seen"], t["start"]):bisect_right(alarm["seen"], t["end"])]
                 for a in t["steps"] if a["start"] <= ts <= a["end"] and CAUSE[alarm["kind"]](a["set"]) == t["what"]]
        if found:
            ts, _, t["alarm"], a = min(found, key=lambda f: f[:2])
            t["secs"] = seconds(ts, a)
    return trials


def main() -> None:
    from control import props_of, read_answers
    from detect import Detector
    from place import OUT, profile as rules
    from works import Works
    fake = OUT.parent
    day = sys.argv[1] if len(sys.argv) > 1 else f"{datetime.now(KST):%Y-%m-%d}"
    path = OUT / f"power_5s_{day}.csv"
    if not path.exists():
        raise SystemExit(f"{path} 가 없습니다.")
    profile = rules()
    names = {e["id"]: e["name"] for e in profile["equipment"]}

    detector, alarms, ts, rows, n, works = Detector(profile), [], None, [], 0, Works(fake)
    first, plain = Detector(profile), []            # 아무것도 배우지 않은 탐지기. 배워서 안 울린 것을 가려낼 때 쓴다

    def feed():
        when = datetime.fromisoformat(ts)
        works.replay(detector, when)
        alarms.extend(detector.see(when, rows)[0])
        plain.extend(first.see(when, rows)[0])
    with open(path, encoding="utf-8-sig", newline="") as f:
        lines = csv.reader(f)
        next(lines)
        for r in lines:
            if len(r) < 13:         # 지금 쓰고 있는 마지막 줄
                continue
            if r[2] != ts:
                if rows:
                    feed()
                ts, rows = r[2], []
            rows.append([int(r[0]), *map(float, r[3:])])
            n += 1
    if rows:
        feed()

    done = read_answers(fake / "power_answers.csv", datetime.fromisoformat(day).date())
    trials = grade(done, alarms)
    learned = [t for t, p in zip(trials, grade(done, plain)) if p["alarm"] and not t["alarm"]]      # 배우기 전이라면 울렸을 것
    trials = [t for t in trials if t not in learned]
    secs = [t["secs"] for t in trials if t["alarm"]]
    print(f"{day}: 값 {n:,}줄, 경보 {len(alarms)}번")
    who = Counter(t["steps"][0]["by"] for t in trials)
    print(f"일으킨 이상 {len(trials)}번({', '.join(f'{k} {v}번' for k, v in who.items())}) 가운데 {len(secs)}번 잡음" + (f". 가운데 값 {median(secs):.1f}초, 가장 늦은 것 {max(secs):.1f}초" if secs else ""))
    for t in trials:
        s = t["steps"][-1]["set"]
        how = {"voltage": f"{s['voltage']:+.0f}V", "load": f"{s['load']:.2f}배", "pf": f"{s['pf']:+.0f}%p"}.get(t["what"], "")
        got = f"{t['secs']:5.1f}초 만에 {KIND[t['alarm']['kind']]}" if t["alarm"] else "못 잡음"
        called = {p["key"]: p["name"] for p in props_of(t["id"])} | {"trip": "차단기 떨어짐", "fire": "불", "halt": "스프링클러"}
        done_by = ", ".join(called[k] for k in t["steps"][0]["props"]) or "조작판"
        print(f"  {t['start']:%H:%M:%S}  {names[t['id']]:<8} {WHAT[t['what']]} {how:<8} {got}   ({t['steps'][0]['by']}: {done_by})")
    if learned:
        print(f"정상 작업을 배워서 울리지 않은 것 {len(learned)}번: " + ", ".join(f"{t['start']:%H:%M} {names[t['id']]}" for t in learned[:8]))
    other = Counter(a["id"] for a in alarms if not hit(a, done))
    known = {e["id"] for e in profile["equipment"] if e["fault"]}
    print("건드리지 않았는데 울린 경보")
    print("  실제 데이터에도 이상이 있던 설비: " + (", ".join(f"{names[i]} {other[i]}번" for i in sorted(known)) or "없음"))
    print(f"  나머지 {len(names) - len(known)}대(헛경보): {sum(v for i, v in other.items() if i not in known)}번")


if __name__ == "__main__":
    main()
