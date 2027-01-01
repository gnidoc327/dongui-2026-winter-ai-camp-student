"""가끔 이상을 일으키는 쪽. 20분에서 30분 사이 아무 때나, 아무 설비에나 하나를 일으킨다. 누가 만지고 있는 동안에는 쉰다.

사람이 건드리는 것과 같은 길(control.py)로 들어간다. 통나무가 저절로 끼이고, 전선이 저절로 헐거워진다.
탐지기(detect.py)와 리포트 담당(report.py)에게는 알려 주지 않는다. 정답표의 made_by 칸에 '자동'으로 남는다.
사람이 고치지 않으면 몇 분 뒤 저절로 풀린다.

끄려면 TWIN_TROUBLE=off, 간격을 바꾸려면 TWIN_TROUBLE=60,120 (초)
"""
from __future__ import annotations

import os
import random
import time

from control import CALM, SELF, Controls, props_of

EVERY = (1200, 1800)        # 초. 다음 이상까지 기다리는 시간
FIRST = (600, 900)          # 처음 켰을 때는 조금 일찍
HANDS_OFF = 600             # 초. 사람이 마지막으로 만진 지 이만큼 지나야 일으킨다. 직접 해 보는 것을 방해하지 않는다
LASTS = (170, 240)          # 아무도 안 고치면 이만큼 이어진다
MANY = 4                    # 함께 쓰는 곳의 이상을 흉내 낼 때 한꺼번에 이상해지는 설비 수
WEIGHT = {"power": 1, "meter": 1, "cable": 2}       # 어느 설비에나 있는 물건은 드물게, 그 설비만의 물건은 자주
OWN_WEIGHT = 5


def settings() -> tuple[float, float] | None:
    """몇 초마다 일으킬지. 끄면 None."""
    text = os.environ.get("TWIN_TROUBLE", "").strip()
    if text == "off":
        return None
    try:
        lo, hi = map(float, text.split(","))
        return lo, hi
    except ValueError:
        return EVERY


class Trouble:
    def __init__(self, controls: Controls, ids: list[int], every: tuple[float, float], rng: random.Random | None = None):
        self.controls, self.ids, self.every, self.rng = controls, ids, every, rng or random.Random()
        self.last: tuple[str, list[int]] = ("", [])
        self.next = time.time() + self.rng.uniform(*(min(a, b) for a, b in zip(FIRST, every)))

    def make(self) -> list[int]:
        """하나를 일으키고 다음 때를 정한다. 바로 앞과 같은 이상, 같은 설비는 고르지 않는다."""
        r, keep, now = self.rng, self.rng.uniform(*LASTS), time.time()
        if self.controls.active or now - self.controls.hand < min(HANDS_OFF, self.every[0]):
            self.next = now + 30                    # 아직 안 끝난 것이 있거나 누가 만지는 중이다. 조금 뒤에 다시 본다
            return []
        self.next = now + r.uniform(*self.every)
        free = [i for i in self.ids if i not in self.last[1]]
        if self.last[0] != "여러 대" and len(free) >= MANY and r.random() < .15:         # 가끔은 들어오는 전기가 눌려 여러 대가 함께 낮아진다
            what, picked = "여러 대", r.sample(free, MANY)
            for i in picked:
                self.controls.set(i, {**CALM, "voltage": round(-r.uniform(22, 30), 1)}, by=SELF, keep=keep)
        else:
            eid = r.choice(free)
            keys = [p["key"] for p in props_of(eid) if p["key"] != self.last[0] and p["name"] and not p["work"]]
            what, picked = r.choices(keys, [WEIGHT.get(k, OWN_WEIGHT) for k in keys])[0], [eid]
            self.controls.prop(eid, what, True, by=SELF, keep=keep)
        self.last = what, picked
        return picked
