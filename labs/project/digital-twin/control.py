"""설비를 건드리는 쪽. 조작판으로 값을 바꾸거나, 공장 안의 물건(전원 단추, 전선, 통나무 따위)을 건드린다.

값이 만들어진 다음, 파일과 화면으로 나가기 전에 끼어들어 바꾼다. 그래서 파일에 쌓이는 값과 화면의 값이 같다.
탐지기(detect.py)와 리포트 담당(report.py)은 이 파일을 부르지 않는다. 무엇을 건드렸는지 모른 채 값만 본다.
무엇을 언제 건드렸는지는 정답표(data/fake/power_answers.csv)에만 남는다. score.py가 이것으로 채점한다.
"""
from __future__ import annotations

import csv
import json
import math
import random
import sys
import time
from collections import deque
from datetime import datetime, timedelta, timezone
from pathlib import Path

KST = timezone(timedelta(hours=9))
STEP = 5
KEEP = 300                  # 초. 건드린 것은 마지막으로 만진 때부터 5분 뒤 저절로 풀린다
AFTER = 150                 # 초. 멈추거나 불이 난 뒤에는 적어도 이만큼 그대로 둔다
CALM = {"voltage": 0.0, "load": 1.0, "pf": 0.0, "stop": False, "stuck": False}      # 아무것도 안 건드린 상태
LIMITS = {"voltage": (-40, 40), "load": (0.2, 2.5), "pf": (-50, 0)}                 # 더하는 V, 전류의 배수, 더하는 %p
NAMES = {"voltage": "전압", "load": "부하", "pf": "역률"}
COLUMNS = ["equipment_id", "equipment", "clicked", "start", "end", "voltage_add", "load_x", "pf_add", "stop", "stuck", "ended_by", "made_by", "props"]
HAND, SELF = "사람", "자동"

# ── 그대로 두면 생기는 일: 까닭마다 (연기가 나는 초, 끝나는 초, 끝에 생기는 일) ──
# trip: 차단기가 떨어져 설비가 멈춘다. fire: 불이 붙고 설비도 멈춘다
LEFT = {
    "overload": (25, 50, "trip"),       # 힘에 부쳐 열이 쌓인다. 차단기가 먼저 떨어진다
    "hot": (0, 50, "fire"),             # 멈췄어도 끼인 채로 두면, 달아오른 모터의 기름에 불이 붙는다
    "low": (40, 90, "trip"),            # 전압이 낮으면 모터가 열을 받는다. 보호 장치가 세운다
    "loose": (35, 75, "fire"),          # 헐거운 이음매에서 불꽃이 튀다가 피복에 붙는다
    "strip": (30, 70, "fire"),          # 멀티탭 하나에 난로 여러 대. 멀티탭이 녹는다
    "blocked": (30, 70, "fire"),        # 바람이 막힌 건조기 안에 열이 갇힌다
    "high": (40, 90, "fire"),           # 높은 전압을 절연이 버티지 못한다
}
WORSE = 1.2                             # 연기가 날 때쯤이면 값도 이만큼 더 나빠진다
FIRE = "fire"                           # 사람이 켤 수 없다. 끌 수만 있다
HALT = "halt"                           # 스프링클러가 터져 공장 전체가 멈췄다. 설비마다 따로 풀 수 없다
BURST = 25                              # 초. 불을 이만큼 두면 스프링클러가 터진다
WATER = 25                              # 초. 물이 나오는 시간
DOUSED = 6                              # 초. 물이 나온 지 이만큼이면 불이 꺼진다
HALTED = 180                            # 초. 아무도 다시 켜지 않으면 이만큼 뒤에 저절로 켜진다

# ── 공장 안의 물건: (누르면 하는 일, 되돌리는 일, 값에 생기는 일, 그대로 두면 탈이 나는 까닭) ──
PROPS = {
    "power": ("전원 끄기", "전원 켜기", {"stop": True}, None),
    "cable": ("전선 건드리기", "전선 다시 조이기", {"voltage": -28.0}, "loose"),     # R상만 떨어지고, 값마다 흔들린다
    "meter": ("계측기 통신선 뽑기", "통신선 다시 꽂기", {"stuck": True}, None),
    "log": ("통나무 끼우기", "통나무 빼기", {"load": 1.9}, "overload"),
    "metal": ("쇳덩이 떨어뜨리기", "쇳덩이 꺼내기", {"load": 1.9}, "overload"),
    "wrench": ("금형에 스패너 떨어뜨리기", "스패너 빼기", {"load": 1.9}, "overload"),
    "door": ("안전문 열기", "안전문 닫기", {"stop": True}, None),                    # 문이 열리면 멈추고, 닫으면 다시 돈다
    "fuse": ("콘덴서 퓨즈 뽑기", "퓨즈 다시 끼우기", {"pf": -25.0}, None),
    "cover": ("바람구멍에 비닐 붙이기", "비닐 떼기", {"load": 0.28}, "blocked"),       # 바람이 막히면 송풍기는 헛돌아 전류가 준다
    "weight": ("너무 무거운 짐 매달기", "짐 내려놓기", {"load": 1.7}, "overload"),
    "lamp": ("전등 깨뜨리기", "전등 갈아 끼우기", {"load": 0.3}, None),
    "heaters": ("난로 여러 대 꽂기", "난로 뽑기", {"load": 1.7}, "strip"),
    FIRE: ("", "소화기로 불 끄기", {"stop": True}, None),
    HALT: ("", "공장 다시 켜기", {"stop": True}, None),
    "thrown": ("", "끼인 물건 빼기", {"load": 1.8}, "overload"),                      # 던진 상자나 드럼통이 끼었다. 단추로는 켤 수 없고 던져서 맞혀야 한다
    "busy": ("일감 늘리기", "일감 되돌리기", {"load": 1.35}, None),                   # 사고가 아니다. 정상 작업도 처음에는 울린다
}
NORMAL = {"busy"}                       # 정상 작업. 저절로 나는 이상으로는 쓰지 않는다
PANELS, MOLDERS = (5, 11, 18), (12, 13, 14, 17)
OWN = {1: ["log"], 2: ["lamp"], 3: ["metal"], 4: ["metal"], 15: ["cover"], 16: ["weight"],
       **{i: ["wrench", "door", "fuse"] for i in MOLDERS}, **{i: ["heaters"] for i in PANELS}}
CALLED = {("power", 2): ("전등 스위치 끄기", "전등 스위치 켜기"), **{("power", i): ("차단기 내리기", "차단기 올리기") for i in PANELS},
          **{("cable", i): ("단자 나사 풀기", "단자 나사 조이기") for i in PANELS}}
CABLE_DROP = (20, 38)


def props_of(eid: int) -> list[dict]:
    """이 설비에서 건드릴 수 있는 물건들."""
    keys = [*OWN.get(eid, []), "power", *([] if eid == 2 else ["cable"]), "meter", *([] if eid == 2 or eid in PANELS else ["thrown", "busy"])]
    return [{"key": k, "name": (c := CALLED.get((k, eid), PROPS[k]))[0], "undo": c[1], "work": k in NORMAL} for k in keys]


def mix(base: dict, props) -> dict:
    """조작판으로 바꾼 것에 물건이 일으키는 일을 더한다."""
    s = dict(base)
    for k in props:
        does = PROPS[k][2]
        s["voltage"] += does.get("voltage", 0)
        s["load"] *= does.get("load", 1)
        s["pf"] += does.get("pf", 0)
        s["stop"] |= does.get("stop", False)
        s["stuck"] |= does.get("stuck", False)
    return {k: round(min(max(v, LIMITS[k][0]), LIMITS[k][1]), 2) if k in LIMITS else v for k, v in s.items()}


def causes(now: dict, props, tripped: bool) -> set[str]:
    """그대로 두면 탈이 나는 까닭들. 급할 때 전원부터 끄면 열이 쌓이지 않아 불을 막는다. 이미 달아올라 차단기가 떨어졌으면 끼인 것까지 치워야 한다."""
    if now["stop"]:
        return {"hot"} if tripped and now["load"] >= 1.5 and not {FIRE, HALT} & set(props) else set()       # 젖은 동안에는 안 탄다
    found = {PROPS[k][3] for k in props} - {None}
    if now["load"] >= 1.5 and not found & {"overload", "strip"}:
        found.add("overload")
    if now["voltage"] >= 20:
        found.add("high")
    if now["voltage"] <= -20 and "loose" not in found:
        found.add("low")
    return found


class Refused(ValueError):
    """받아들이지 않는 까닭. 화면에 그대로 보여 준다."""


def check(body: dict) -> dict:
    """화면에서 온 값을 다시 검사한다. 화면을 거치지 않고 바로 보낸 것도 여기서 걸린다."""
    want = {}
    for key, (lo, hi) in LIMITS.items():
        x = body.get(key, CALM[key])
        if isinstance(x, bool) or not isinstance(x, (int, float)) or not math.isfinite(x):
            raise Refused(f"{NAMES[key]} 값이 숫자가 아닙니다.")
        if not lo <= x <= hi:
            raise Refused(f"{NAMES[key]}은 {lo}부터 {hi}까지만 바꿀 수 있습니다.")
        want[key] = round(float(x), 2)
    for key in ("stop", "stuck"):
        if not isinstance(body.get(key, False), bool):
            raise Refused("켜고 끄는 값이 잘못됐습니다.")
        want[key] = body.get(key, False)
    return want


def next_tick(t: float) -> datetime:
    """이 순간 다음에 나오는 값의 시각. 값은 0초, 5초, 10초에 맞춰 나온다."""
    return datetime.fromtimestamp((t // STEP + 1) * STEP, KST).replace(tzinfo=None)


class Controls:
    """설비마다 지금 건드려 둔 것."""

    def __init__(self, names: dict[int, str], folder: Path, rng: random.Random | None = None):
        self.names, self.rng = names, rng or random.Random()
        self.answers, self.memo = folder / "power_answers.csv", folder / "power_control.json"
        self.active: dict[int, dict] = {}
        self.hand = 0.0                             # 사람이 마지막으로 만진 때
        self.fire_since: float | None = None        # 공장 어딘가에 불이 있은 때부터
        self.burst: float | None = None             # 스프링클러가 터진 때. 공장이 다시 켜지면 None
        self.done: deque = deque(maxlen=200)        # 끝난 조작. 채점에 쓴다
        self.last: dict[int, list] = {}             # 센서를 굳힐 때 되풀이할 값
        self._add_columns()

    # ── 건드리기 ──
    def set(self, eid: int, base: dict, by: str = HAND, keep: float = KEEP) -> None:
        """조작판. 값을 직접 바꾼다. 건드려 둔 물건은 그대로 둔다."""
        a = self.active.get(eid)
        self._change(eid, base, a["props"] if a else [], bool(a and a["tripped"]), by, keep)

    def prop(self, eid: int, key: str, on: bool, by: str = HAND, keep: float = KEEP) -> None:
        """물건 하나를 건드리거나 되돌린다."""
        a = self.active.get(eid)
        base, props, tripped = (a["base"], a["props"], a["tripped"]) if a else (CALM, [], False)
        if key not in {p["key"] for p in props_of(eid)} and not (key == FIRE in props and not on):
            raise Refused("그 설비에는 없는 물건입니다.")
        if FIRE in props and key != FIRE:
            raise Refused("불부터 꺼야 합니다. 소화기를 쓰세요.")
        if HALT in props and (on or key == "power"):        # 끼인 것을 치우는 일은 멈춘 동안에도 할 수 있다
            raise Refused("공장 전체가 멈춰 있습니다. 공장부터 다시 켜세요.")
        if on:
            props = props if key in props else [*props, key]
        else:
            props = [k for k in props if k != key]
        self._change(eid, base, props, tripped and key != "power", by, keep)

    def reset(self, eid: int, by: str = HAND) -> None:
        """모두 원래대로. 불도 끄고 물건도 치우고 전원도 켠다. 공장 전체가 멈춘 것은 그대로다."""
        self.hand = time.time()
        a = self.active.get(eid)
        if a and HALT in a["props"]:
            self._change(eid, CALM, [HALT], False, by, KEEP)
        else:
            self._end(eid, by)
            self._save()

    def _change(self, eid: int, base: dict, props: list, tripped: bool, by: str, keep: float) -> None:
        now, old, want = time.time(), self.active.get(eid), mix(base, props)
        if by == HAND:
            self.hand = now
        if old and HALT in props and HALT in old["props"]:
            keep = old["until"] - now               # 멈춘 동안 하나를 만져도 공장은 다 같이 켜진다
        if old and old["set"] == want and set(old["props"]) == set(props) and old["tripped"] == tripped:
            old["until"], old["base"] = now + keep, base      # 같은 것을 또 누르면 시간만 늘린다
        else:
            calm = base == CALM and not props
            self._end(eid, by if calm else "바꿈")
            if not calm:
                since = {c: old["since"].get(c, now) if old else now for c in causes(want, props, tripped)}      # 까닭마다 언제부터였나
                self.active[eid] = {"id": eid, "base": base, "props": props, "tripped": tripped, "set": want, "by": by, "since": since,
                                    "smoke": bool(old and old["smoke"] and since), "clicked": now, "until": now + keep, "start": None, "end": None}
        self._save()

    def step(self) -> bool:
        """1초마다. 그대로 둔 것이 나빠진다: 연기가 나고, 그래도 두면 멈추거나 불이 난다. 오래 둔 것은 저절로 풀린다. 바뀌면 True."""
        now, changed = time.time(), self._sprinkle()
        for eid, a in list(self.active.items()):
            smoke, end = any(now - t >= LEFT[c][0] for c, t in a["since"].items()), self._next(a)
            if now >= a["until"]:
                self._end(eid, "시간")
                self._save()
            elif end and end[0] <= 0:
                worse = [k for k in ([FIRE] if end[1] == "fire" else []) + ["power"] if k not in a["props"]]
                self._change(eid, a["base"], [*a["props"], *worse], True, a["by"], max(a["until"] - now, AFTER))
            elif smoke != a["smoke"]:
                a["smoke"] = smoke
            else:
                continue
            changed = True
        return changed

    # ── 스프링클러 ──
    def _sprinkle(self) -> bool:
        """불을 오래 두면 스프링클러가 터지고 공장 전체가 멈춘다. 물이 불을 끈다. 바뀌면 True."""
        now, burning = time.time(), [i for i, a in self.active.items() if FIRE in a["props"]]
        self.fire_since = (self.fire_since or now) if burning else None
        if self.burst is None:
            if not burning or now - self.fire_since < BURST:
                return False
            self.burst = now
            by = self.active[burning[0]]["by"]
            for eid in self.names:
                a = self.active.get(eid)
                self._change(eid, a["base"] if a else CALM, [*(a["props"] if a else []), HALT], bool(a and a["tripped"]), by, HALTED)
            return True
        if burning and now - self.burst >= DOUSED:
            for eid in burning:
                a = self.active[eid]
                self._change(eid, a["base"], [k for k in a["props"] if k != FIRE], a["tripped"], a["by"], KEEP)
            return True
        if not any(HALT in a["props"] for a in self.active.values()):       # 3분이 지나 저절로 켜졌다
            self.burst = None
            return True
        return False

    def restart(self) -> None:
        """공장을 다시 켠다. 까닭이 남은 설비는 멈춘 채로 있다."""
        if self.burst is None:
            raise Refused("공장은 멈춰 있지 않습니다.")
        if time.time() - self.burst < WATER:
            raise Refused("물이 아직 나오고 있습니다. 그치면 켤 수 있습니다.")
        self.burst = None
        for eid, a in list(self.active.items()):
            if HALT in a["props"]:
                self._change(eid, a["base"], [k for k in a["props"] if k != HALT], a["tripped"], HAND, KEEP)

    def factory(self) -> dict:
        """공장 전체의 상태. 스프링클러가 터질 때까지 남은 초, 물이 그칠 때까지 남은 초, 멈춰 있는지."""
        now = time.time()
        return {"next": max(0, round(self.fire_since + BURST - now)) if self.fire_since and self.burst is None else None,
                "water": max(0, round(self.burst + WATER - now)) if self.burst else 0, "halted": self.burst is not None}

    def _next(self, a: dict) -> tuple[float, str] | None:
        """그대로 두면 몇 초 뒤 무슨 일이 생기나."""
        now = time.time()
        return min(((t + LEFT[c][1] - now, LEFT[c][2]) for c, t in a["since"].items()), default=None)

    def shown(self) -> list[dict]:
        """화면에 보낼 것. 컴퓨터마다 시계가 달라서 때가 아니라 남은 초를 보낸다."""
        out = []
        for i, a in self.active.items():
            end = self._next(a)
            out.append({"id": i, **a["set"], "base": a["base"], "left": max(0, round(a["until"] - time.time())), "auto": a["by"] == SELF, "props": a["props"], "tripped": a["tripped"],
                        "smoke": a["smoke"], "next": end and {"what": end[1], "left": max(0, round(end[0]))}})
        return out

    # ── 값 바꾸기: Factory가 값을 만들 때마다 부른다 ──
    def apply(self, eid: int, ts: datetime, volt: list, amp: list, pfs: list) -> tuple[list, list, list]:
        a = self.active.get(eid)
        if not a:
            return volt, amp, pfs
        a["start"], a["end"] = a["start"] or ts, ts
        s, volt = a["set"], [v + a["base"]["voltage"] for v in volt]
        worse = WORSE if a["smoke"] else 1
        if "cable" in a["props"]:                   # 헐거운 전선은 그 상의 전압만, 닿았다 떨어졌다 하며 떨어진다
            volt[0] -= self.rng.uniform(*CABLE_DROP) * worse
        if s["stop"]:                               # 멈추면 전압만 걸려 있고 전류와 역률은 0
            return volt, [0.0] * 3, [0.0] * 3
        return volt, [x * s["load"] * (worse if s["load"] > 1 else 1) for x in amp], [max(0.0, x + s["pf"]) for x in pfs]

    def freeze(self, eid: int, row: list) -> list:
        """센서가 굳은 것을 흉내 낸다. 설비는 계속 도는데 계량기가 마지막 값만 되풀이한다."""
        a = self.active.get(eid)
        if a and a["set"]["stuck"] and eid in self.last:
            return self.last[eid]
        self.last[eid] = row
        return row

    # ── 정답표 ──
    def _end(self, eid: int, by: str) -> None:
        a = self.active.pop(eid, None)
        if a and a["start"]:                        # 값에 한 번도 닿기 전에 풀었으면 남길 것이 없다
            self._write(a, by)

    def _write(self, a: dict, by: str) -> None:
        self.done.append(a)
        s, new = a["set"], not self.answers.exists()
        props = "+".join("trip" if k == "power" and a.get("tripped") else k for k in a.get("props", ()))
        try:
            with open(self.answers, "a", encoding="utf-8-sig" if new else "utf-8", newline="") as f:
                w = csv.writer(f)
                if new:
                    w.writerow(COLUMNS)
                w.writerow([a["id"], self.names[a["id"]], f"{datetime.fromtimestamp(a['clicked'], KST):%Y-%m-%d %H:%M:%S.%f}"[:-3],
                            a["start"], a["end"], s["voltage"], s["load"], s["pf"], int(s["stop"]), int(s["stuck"]), by, a.get("by", HAND), props])
        except OSError as e:                        # 디스크가 차도 값 만들기는 멈추지 않는다
            print(f"정답표에 적지 못했습니다: {e.strerror}", file=sys.stderr, flush=True)

    def _add_columns(self) -> None:
        """누가 일으켰는지(made_by)와 물건(props) 칸이 없던 때의 정답표에 그 칸을 붙인다. 그때는 모두 사람이 조작판으로 건드린 것이다."""
        if not self.answers.exists():
            return
        lines = self.answers.read_text(encoding="utf-8-sig").splitlines()
        if lines and "made_by" not in lines[0]:
            text = "\r\n".join([",".join(COLUMNS), *(f"{x},{HAND}," for x in lines[1:] if x)]) + "\r\n"
            spare = self.answers.with_suffix(".tmp")
            spare.write_bytes(text.encode("utf-8-sig"))
            spare.replace(self.answers)

    def _save(self) -> None:
        """갑자기 꺼져도 정답표에 남길 수 있게 지금 건드려 둔 것을 적어 둔다."""
        try:
            self.memo.write_text(json.dumps([{k: a[k] for k in ("id", "set", "clicked", "by", "props", "tripped")}
                                             for a in self.active.values()]), encoding="utf-8")
        except OSError:
            pass

    def recover(self, last: datetime | None) -> None:
        """다시 켰을 때: 꺼지기 전에 건드려 둔 것을 마지막 값의 시각까지로 적고 푼다. 오늘 것은 읽어 온다."""
        try:
            left = json.loads(self.memo.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            left = []
        for a in left:
            if last and next_tick(a["clicked"]) <= last and a["id"] in self.names:
                self._write({**a, "start": next_tick(a["clicked"]), "end": last}, "다시 켬")
        self._save()
        self.done.clear()
        self.done.extend(read_answers(self.answers, last.date() if last else None)[-200:])


def read_answers(path: Path, day=None) -> list[dict]:
    """정답표를 읽는다. day를 주면 그날 것만."""
    if not path.exists():
        return []
    out = []
    with open(path, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            start = datetime.fromisoformat(r["start"])
            if day and start.date() != day:
                continue
            out.append({"id": int(r["equipment_id"]), "start": start, "end": datetime.fromisoformat(r["end"]),
                        "clicked": datetime.fromisoformat(r["clicked"]).replace(tzinfo=KST).timestamp(), "by": r.get("made_by") or HAND, "props": [k for k in (r.get("props") or "").split("+") if k],
                        "set": {"voltage": float(r["voltage_add"]), "load": float(r["load_x"]), "pf": float(r["pf_add"]),
                                "stop": r["stop"] == "1", "stuck": r["stuck"] == "1"}})
    return out
