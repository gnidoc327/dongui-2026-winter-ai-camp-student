"""LLM에게 보여 줄 사실을 만드는 곳. 흘러나온 값을 쌓아 두었다가, 물어보면 짧은 문장으로 적어 준다.

숫자는 모두 여기서 계산한다. LLM은 계산하지 않고 여기 적힌 숫자를 옮겨 쓰기만 한다(writer.py가 검사한다).
화면의 '본 값'에도 이 문장이 그대로 나온다. LLM이 무엇을 보고 그렇게 썼는지 사람이 다시 볼 수 있다.

보는 것은 값과 탐지기(detect.py), 그리고 사람이 '정상 작업'이라고 알려 준 것뿐이다.
누가 무엇을 건드렸는지, 불이 났는지는 모른다.
"""
from __future__ import annotations

from collections import Counter, deque
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from statistics import mean, variance
from typing import NamedTuple

from detect import SAFE, STOPPED_KW, Detector, beyond
from score import KIND

STEP = 5
SURE = 2                            # 이상한 값이 이만큼 이어져야 이상으로 친다. 한 번 튀고 만 것은 10분 리포트에만 적는다
MILD = 4                            # 안전 한계 안이면 정상 작업일 수도 있으니 이만큼(20초) 지켜보고 쓴다
BEFORE = timedelta(minutes=5)       # '이상이 나기 앞'은 이만큼을 본다
JOINED = timedelta(seconds=15)      # 앞의 이상이 끝나고 이 안에 난 것은 이어진 일로 본다
KW = 7                              # 한 줄에서 전력이 있는 칸
WHAT = {1: "프레스", 2: "천장 조명", 3: "분쇄기", 4: "분쇄기", 5: "분전반", 11: "분전반", 12: "사출 성형기", 13: "사출 성형기",
        14: "사출 성형기", 15: "원료 건조기", 16: "천장 크레인", 17: "사출 성형기", 18: "분전반"}


class Part(NamedTuple):
    """설비 한 대의 한 줄에서 읽을 값."""
    name: str
    cells: slice
    unit: str
    low: str                # 아래로 벗어나면 울리는 경보
    high: str | None        # 위로 벗어나면 울리는 경보. 역률은 높아서 나쁠 것이 없다


VOLT = Part("전압", slice(1, 4), "V", "voltage_low", "voltage_high")
AMP = Part("전류", slice(4, 7), "A", "current_low", "current_high")
PF = Part("역률", slice(8, 9), "%", "power_factor", None)
PART = {"voltage_low": VOLT, "voltage_high": VOLT, "current_low": AMP, "current_high": AMP, "power_factor": PF}     # 경보 -> 그 경보가 보는 값


@dataclass(eq=False)
class Ring:
    """경보가 한 번 울린 것. 풀렸다가 또 울리면 새것으로 센다."""
    key: str                # 경보를 가리키는 이름. 화면도 같은 모양으로 만들어 짝을 맞춘다
    id: int
    kind: str
    start: datetime
    work: bool = False      # 정상 작업 중이라고 알려 둔 설비인데 울렸는지
    excused: bool = False   # 사람이 정상 작업이라고 해서 꺼졌는지
    far: bool = False       # 안전 한계까지 넘은 적이 있는지
    told: str = ""          # 리포트 담당이 챙겼을 때 급했는지. 아직이면 빈칸
    seen: list[tuple[datetime, float]] = field(default_factory=list)        # 이상한 값이 나온 때와 그 값(가장 벗어난 상)

    def add(self, ts: datetime, value: float) -> None:
        self.seen.append((ts, value))
        self.far = self.far or self.kind in SAFE and beyond(self.kind, value, SAFE[self.kind])

    @property
    def last(self) -> datetime:
        return self.seen[-1][0]

    @property
    def sure(self) -> bool:
        return len(self.seen) >= SURE

    @property
    def grade(self) -> str:
        return "안전 한계 안" if self.kind in SAFE and not self.far else "급함"

    @property
    def due(self) -> bool:
        """리포트를 쓸 때가 됐나. 안전 한계 안이라고 썼던 것이 한계를 넘으면 다시 쓴다."""
        return self.told != self.grade and len(self.seen) >= (SURE if self.grade == "급함" else MILD)

    @property
    def long(self) -> str:
        s = round((self.last - self.start).total_seconds()) + STEP
        return f"{s}초" if s < 60 else f"{s // 60}분 {s % 60}초" if s % 60 else f"{s // 60}분"


def ga(word: str) -> str:
    """받침이 있으면 '이', 없으면 '가'."""
    return "이" if (ord(word[-1]) - ord("가")) % 28 else "가"


def span(part: Part, values: list[float]) -> str:
    lo, hi = min(values), max(values)
    return f"{part.name} {lo:.1f}{part.unit}" if lo == hi else f"{part.name} {lo:.1f}~{hi:.1f}{part.unit}"


class Facts:
    def __init__(self, profile: dict, keep: int):
        self.names, self.kw = {e["id"]: e["name"] for e in profile["equipment"]}, profile["kw"]
        self.detector = Detector(profile)
        self.ticks: deque[tuple[datetime, dict[int, list]]] = deque(maxlen=keep)        # (시각, {설비: 한 줄})
        self.rings: deque[Ring] = deque(maxlen=3000)                                    # 지금까지 울린 것
        self.on: dict[tuple[int, str], Ring] = {}                                       # 지금 울리는 것
        self.ended: set[int] = set()                                                    # 방금 정상 작업이 끝난 설비
        self.learned: dict[tuple[int, str], float] = {}                                 # 정상 작업에서 배운 한계
        self.lessons: deque[tuple[datetime, int, str, float]] = deque(maxlen=200)       # 그것을 배운 때

    # -- 값 받기 --
    def see(self, ts: datetime, rows: list[list]) -> None:
        """5초치 값을 탐지기에 넣고, 울린 것을 적어 둔다."""
        working, self.ended = self.ended | set(self.detector.works), set()
        self.ticks.append((ts, {r[0]: r for r in rows}))
        self.detector.see(ts, rows)
        self.detector.news.clear()
        for a in self.detector.open.values():
            spot = a["id"], a["kind"]
            if a["since"] == ts:            # 새로 울렸거나, 풀렸다가 또 울렸다
                self.on[spot] = Ring(f"{a['id']}|{a['kind']}|{a['start'].isoformat()}", *spot, ts, work=a["id"] in working)
                self.rings.append(self.on[spot])
            if a["calm"] == 0:              # 이번 값도 이상하다
                self.on[spot].add(ts, a["value"])
        self.on = {spot: ring for spot, ring in self.on.items() if spot in self.detector.open}
        learned = {(eid, kind): limit for eid, limits in self.detector.learned.items() for kind, limit in limits.items()}
        self.lessons += [(ts, *spot, limit) for spot, limit in learned.items() if self.learned.get(spot) != limit]
        self.learned = learned

    def learn(self, saved: dict) -> list[Ring]:
        """사람이 '정상 작업'이라고 알려 준 것(app.py가 적은 power_learned.json)을 받아들인다. 그래서 꺼진 것을 돌려준다."""
        working = set(self.detector.works)
        excused = [self.on.pop((a["id"], a["kind"])) for a in self.detector.load(saved)]
        for ring in excused:
            ring.excused = True
        self.ended = working - set(self.detector.works)
        return excused

    @property
    def now(self) -> datetime:
        return self.ticks[-1][0]

    def still(self, ids: list[int]) -> list[Ring]:
        """이 설비들에서 아직 이상한 것 전부. 한 번 튀었다가 돌아온 것은 뺀다."""
        return [r for r in self.on.values() if r.id in ids and (r.sure or r.last == self.now)]

    def rows(self, eid: int, start: datetime, end: datetime | None = None) -> list[list]:
        """그동안 이 설비의 값."""
        return [machines[eid] for ts, machines in self.ticks if start <= ts <= (end or self.now)]

    # -- 이상 리포트에 줄 것. 한 줄을 만드는 함수는 할 말이 없으면 빈칸을 돌려준다 --
    def incident(self, new: list[Ring], case: list[Ring], again: str) -> list[str]:
        """new: 새로 울린 것. case: 그 사건에서 지금까지 울린 것. again: 고쳤다던 것이 또 났으면 그 말."""
        ids, r = list(dict.fromkeys(r.id for r in new)), new[0]
        if len(ids) == 1:
            out = [f"{self.called(r.id)} {KIND[r.kind]}: {self._peak(r)}({self._usual(r)}), {r.start:%H:%M:%S}부터 {r.long}째" for r in new]
            out += [*map(self._safe, new), again, *self._before(r, case), self._volts(r), self._power(r), self._others(r)]
        else:
            values = ", ".join(f"{self.names[x.id]} {self._value(x)}" for x in new) if r.kind in PART else f"모두 {self._value(r)}"
            out = [f"{len(ids)}대가 같은 때에 함께 {KIND[r.kind]}: {', '.join(map(self.called, ids))}. {r.start:%H:%M:%S}부터 {r.long}째",
                   f"지금 값: {values}({self._usual(r)})", self._safe(r), again, *(f"어느 설비나 {text}" for text in self._before(r, case))]
            if PART.get(r.kind) is VOLT and len(states := {self.phases(i, r.start) for i in ids}) == 1:
                out.append(f"어느 설비나 {states.pop()}")
        out += [self._elsewhere(ids), *map(self._lesson, ids), self._today(r) if len(ids) == 1 else ""]
        return [text for text in out if text]

    def _safe(self, r: Ring) -> str:
        """안전 한계까지 넘었나. 한계 안이면 일감이 늘어난 정상 작업일 수도 있다."""
        if r.kind not in SAFE:
            return ""
        limit = f"안전 한계({SAFE[r.kind]}{PART[r.kind].unit})"
        if not r.far:
            return f"{limit} 안에 있음"
        over = ("를 넘음" if r.kind.endswith("high") else "보다 낮아짐") + ("" if beyond(r.kind, r.seen[-1][1], SAFE[r.kind]) else ". 지금은 그 안으로 들어왔지만 흔들리는 중임")
        return ("정상 작업 중이라고 알려 둔 설비인데 " if r.work else "") + limit + over

    def _before(self, r: Ring, case: list[Ring]) -> list[str]:
        """바로 앞에 이어지던 이상. 멈춘 것이 사람이 끈 것인지, 다른 이상이 번진 것인지가 여기서 갈린다."""
        out = []
        for p in case:
            if p.id == r.id and p.start < r.start <= p.last + JOINED:
                text = f"{p.start:%H:%M:%S}부터 {p.long} 동안 {KIND[p.kind]}{self._worst(p)}{ga(KIND[p.kind])} 이어지다가 "
                text += "전력이 0이 됨" if r.kind == "stopped" else "이 이상이 남"
                if PART.get(p.kind) is VOLT:
                    text += f". 그동안 {self.phases(p.id, p.start, p.last)}"
                out.append(". ".join(filter(None, [text, self._worse(p)])))
        if r.kind == "stopped" and not out:
            out.append("멈추기 바로 앞까지 값은 평소와 같았음. 갑자기 0이 됨")
        return out

    def _volts(self, r: Ring) -> str:
        """세 상의 전압을 따로."""
        if r.kind != "stopped" and PART.get(r.kind) is not VOLT:
            return ""
        now = ", ".join(f"{name}상 {v:.1f}V" for name, v in zip("RST", self.ticks[-1][1][r.id][VOLT.cells]))
        return ("멈춘 지금도 전압은 들어옴: " if r.kind == "stopped" else "") + f"{now}(평소 {self._range(r.id, VOLT)}). {self.phases(r.id, r.start)}"

    def _power(self, r: Ring) -> str:
        was, now = self.power(r.id, r.start - BEFORE, r.start - timedelta(seconds=1)), self.power(r.id, r.start)
        return f"전력: 이상이 난 뒤 평균 {now:.1f}kW, {self._than(now, was)}" if was and now and r.kind != "stuck" else ""

    def _others(self, r: Ring) -> str:
        """이상한 값 말고 이 설비의 나머지 값."""
        row, odd = self.ticks[-1][1][r.id], {PART.get(x.kind) for x in self.on.values() if x.id == r.id}
        rest = [p for p in (VOLT, AMP, PF) if p not in odd]
        if r.kind == "stopped" or not rest:         # 멈추면 전류와 역률은 0이라 볼 것이 없다
            return ""
        fine = all(self._inside(r.id, p, v) for p in rest for v in row[p.cells])
        return ("되풀이되는 값" if r.kind == "stuck" else "이 설비의 나머지 값") + ("은 평소 범위 안: " if fine else ": ") + ", ".join(span(p, row[p.cells]) for p in rest)

    def _elsewhere(self, ids: list[int]) -> str:
        def told(r: Ring) -> str:
            """맨 처음 탈이 난 설비를 짚을 수 있게, 앞서 이어지던 이상까지 적는다."""
            first = next((p for p in self.rings if p.id == r.id and p.sure and p.start < r.start <= p.last + JOINED and r.start - p.start < BEFORE), None)
            return f"{self.names[r.id]} {KIND[r.kind]}({r.start:%H:%M:%S}부터)" + (f", 그 앞 {first.start:%H:%M:%S}부터 {KIND[first.kind]}" if first else "")
        other = [told(r) for r in self.on.values() if r.sure and r.id not in ids]
        return f"같은 때 다른 설비: {', '.join(other)}" if other else f"다른 설비 {len(self.names) - len(ids)}대에는 이어지는 이상이 없음"

    def _lesson(self, eid: int) -> str:
        """이 설비가 정상 작업에서 배운 범위."""
        parts = dict.fromkeys(PART[kind] for kind in self.detector.learned.get(eid, {}))
        ranges = ", ".join(f"{p.name} {self._range(eid, p)}" for p in parts)
        return f"사람이 정상 작업이라고 알려 준 적이 있어 {self.names[eid]}의 {ranges}까지는 정상으로 봄" if parts else ""

    def _today(self, r: Ring) -> str:
        times = sum(x.sure and (x.id, x.kind, x.start.date()) == (r.id, r.kind, r.start.date()) for x in self.rings)
        return "오늘 이 설비에서 같은 이상은 이번이 " + ("처음" if times < 2 else f"{times}번째")

    # -- 조치 확인에 줄 것 --
    def was(self, case: list[Ring]) -> list[str]:
        """이상 때 무엇이 얼마나 벗어났나. 여러 대에 함께 난 것은 한 줄로."""
        many, together = len({r.id for r in case}) > 1, {}
        for r in case:
            together.setdefault((r.start, r.kind), []).append(r)
        out = []
        for same in list(together.values())[-6:]:
            r = max(same, key=lambda r: r.last)
            who = f"{len(same)}대 " if len(same) > 1 else f"{self.names[r.id]} " if many else ""
            out.append(f"{who}{KIND[r.kind]}: {r.start:%H:%M:%S}부터 {r.long} 동안{self._worst(r)}")
        return out

    def after(self, ids: list[int], case: list[Ring], looks: int) -> list[str]:
        """마지막 값 looks개. 이 사건의 경보만이 아니라 그 설비의 값을 모두 본다."""
        start = self.now - timedelta(seconds=(looks - 1) * STEP)
        if len(ids) > 1:
            return [f"{self.names[i]}, {self._odd(i)}. {self._part(i, VOLT, start)}" for i in ids]
        eid, still = ids[0], self.still(ids)
        stopped = self.ticks[-1][1][eid][KW] < STOPPED_KW
        out = [self._odd(eid), self._power_now(eid, start, case[0].start)]
        out += [self._part(eid, p, start) for p in ([VOLT] if stopped else [VOLT, AMP, PF])]
        out += [self._worse(r) for r in still]
        if gone := dict.fromkeys(KIND[r.kind] for r in case if PART.get(r.kind) in (AMP, PF)) if stopped else None:
            out.append(f"{', '.join(gone)}{ga(list(gone)[-1])} 정말 없어졌는지는 다시 켜 봐야 앎. 멈춰 있으면 전류가 흐르지 않음")
        if "stuck" in {r.kind for r in case} - {r.kind for r in still}:
            out.append("값이 다시 5초마다 바뀜")
        return [text for text in out if text]

    def _odd(self, eid: int) -> str:
        return "지금 이상한 것: " + (", ".join(KIND[r.kind] + ("(전력 0kW)" if r.kind == "stopped" else "") for r in self.still([eid])) or "없음")

    def _power_now(self, eid: int, start: datetime, first: datetime) -> str:
        rows = self.rows(eid, start)
        zero, now, was = sum(r[KW] < STOPPED_KW for r in rows), self.power(eid, start), self.power(eid, first - BEFORE, first - timedelta(seconds=1))
        if zero:
            return f"전력: {len(rows) * STEP}초 내내 0kW" if zero == len(rows) else f"전력: {len(rows)}번 가운데 {zero}번 0kW, 마지막 값 {rows[-1][KW]:.1f}kW"
        return f"전력: {len(rows) * STEP}초 평균 {now:.1f}kW" + (f", 이상이 나기 {self._than(now, was)}" if was else "")

    def _part(self, eid: int, part: Part, start: datetime) -> str:
        """이 값이 평소 범위 안에 있었나. 벗어났으면 몇 번이나. 전류와 역률은 돌고 있을 때 것만 본다."""
        rows = [r[part.cells] for r in self.rows(eid, start) if part is VOLT or r[KW] >= STOPPED_KW]
        out = [not all(self._inside(eid, part, v) for v in values) for values in rows]
        text = span(part, [v for values in rows for v in values])
        if not any(out):
            return f"{text}: 모두 평소 범위 안"
        text += f"(평소 {self._range(eid, part)}): {len(rows)}번 가운데 {sum(out)}번 벗어남"
        if not any(out[-3:]):
            return f"{text}. 그 뒤로는 모두 평소 범위 안"
        return f"{text}. {self.phases(eid, start)}" if part is VOLT else text

    # -- 10분 리포트에 줄 것 --
    def window(self, start: datetime, end: datetime) -> dict | None:
        """그 10분의 숫자. 화면의 표에도 그대로 쓴다. 값이 하나도 없으면 None."""
        ticks = [(ts, m) for ts, m in self.ticks if start <= ts < end]
        before = [sum(r[KW] for r in m.values()) for ts, m in self.ticks if start - (end - start) <= ts < start]
        if not ticks:
            return None
        totals = [(sum(r[KW] for r in m.values()), ts) for ts, m in ticks]
        average, (peak, peak_at) = mean(total for total, _ in totals), max(totals)
        half = (end - start).total_seconds() / STEP / 2             # 값이 반도 안 들어왔으면 앞과 견주지 않는다
        each = {i: sum(m[i][KW] for _, m in ticks) * STEP / 3600 for i in self.names}
        alarms: dict[tuple, dict] = {}
        for r in self.rings:
            if hits := [ts for ts, _ in r.seen if start <= ts < end]:
                row = alarms.setdefault((r.id, r.kind), {"id": r.id, "name": self.names[r.id], "kind": KIND[r.kind], "times": 0, "secs": 0, "at": f"{hits[0]:%H:%M:%S}"})
                row["times"] += 1
                row["secs"] += len(hits) * STEP
        learned = {(eid, kind): limit for ts, eid, kind, limit in self.lessons if start <= ts < end and self.learned.get((eid, kind)) == limit}
        return {"kwh": round(sum(each.values()), 2), "mean": round(average, 1), "peak": round(peak, 1), "peak_at": f"{peak_at:%H:%M:%S}",
                "diff": round((average / mean(before) - 1) * 100) if min(len(before), len(ticks)) > half and mean(before) else None,      # 앞의 10분에 모두 멈춰 있었으면 견줄 것이 없다
                "filled": round(len(ticks) * STEP / 60, 1),
                "top": [[self.names[i], round(v, 2)] for i, v in sorted(each.items(), key=lambda t: -t[1])[:3]],
                "learned": [{"id": eid, "name": self.names[eid], "kind": KIND[kind], "limit": limit} for (eid, kind), limit in learned.items()],
                "alarms": sorted(alarms.values(), key=lambda row: -row["secs"])}

    def period(self, start: datetime, end: datetime, w: dict) -> list[str]:
        """window()의 숫자를 LLM에게 줄 문장으로."""
        out = [f"설비 {len(self.names)}대가 쓴 전력량 {w['kwh']}kWh, 평균 {w['mean']}kW, 가장 높은 때 {w['peak']}kW({w['peak_at']})"]
        if w["diff"] is not None:
            how = f"보다 {abs(w['diff'])}% {'높음' if w['diff'] > 0 else '낮음'}" if abs(w["diff"]) > 2 else "과 비슷함"
            out.append(f"평균 전력은 앞의 같은 시간{how}")
        if w["filled"] * 60 < (end - start).total_seconds():
            out.append(f"값이 들어온 시간은 {w['filled']:g}분뿐임")
        out.append("많이 쓴 설비: " + ", ".join(f"{name} {kwh}kWh" for name, kwh in w["top"]))
        mine = [r for r in self.rings if r.start < end and r.last >= start]
        for eid in dict.fromkeys(r.id for r in mine if r.sure):
            chain = [r for r in mine if r.id == eid and r.sure]
            how = "정상 작업이라고 알려 줌" if chain[-1].excused else "아직 이어지는 중" if max(r.last for r in chain) >= end - JOINED else "돌아옴"
            out.append(f"이어진 이상({how}) {self.called(eid)}: " + ", ".join(f"{r.start:%H:%M}부터 {KIND[r.kind]} {r.long}" for r in chain[:6]))
        if once := Counter((r.id, r.kind) for r in mine if not r.sure):
            out.append("한 번 튀고 바로 돌아온 것: " + ", ".join(f"{self.names[eid]} {KIND[kind]} {n}번" for (eid, kind), n in once.items()))
        if not mine:
            out.append("이상: 없음")
        return out + [f"새로 배운 것: {self._lesson(eid)}" for eid in dict.fromkeys(x["id"] for x in w["learned"])]

    # -- 문장 조각 --
    def called(self, eid: int) -> str:
        """설비 이름과 무엇을 하는 설비인지."""
        name, what = self.names[eid], WHAT.get(eid, "설비")
        return name if what in name else f"{name}({what})"

    def _limits(self, eid: int, part: Part) -> tuple[float, float]:
        """이 설비의 지금 평소 범위. 정상 작업에서 배워 넓어졌을 수 있다."""
        return self.detector.limit(eid, part.low), self.detector.limit(eid, part.high) if part.high else 100

    def _inside(self, eid: int, part: Part, value: float) -> bool:
        lo, hi = self._limits(eid, part)
        return lo <= value <= hi

    def _range(self, eid: int, part: Part) -> str:
        lo, hi = self._limits(eid, part)
        return f"{lo:g}~{hi:g}{part.unit}" if part.high else f"{lo:g}{part.unit} 이상"

    def _usual(self, r: Ring) -> str:
        if r.kind in PART:
            return f"평소 {self._range(r.id, PART[r.kind])}"
        return "평소에는 5초마다 조금씩 바뀜" if r.kind == "stuck" else f"평소 {self.kw[0]:.1f}~{self.kw[1]:.1f}kW"

    def _value(self, r: Ring) -> str:
        """지금 값."""
        value = r.seen[-1][1]
        if r.kind in PART:
            return f"{value:.1f}{PART[r.kind].unit}"
        return f"똑같은 값이 {value:.0f}번째" if r.kind == "stuck" else "전력 0kW"

    def _worst(self, r: Ring) -> str:
        """그동안 가장 벗어난 값."""
        if r.kind not in PART:
            return ""
        values, unit = [v for _, v in r.seen], PART[r.kind].unit
        return f"(가장 높을 때 {max(values):.1f}{unit})" if r.kind.endswith("high") else f"(가장 낮을 때 {min(values):.1f}{unit})"

    def _peak(self, r: Ring) -> str:
        """가장 벗어난 값을 앞에, 지금 값을 뒤에. LLM은 맨 앞의 숫자를 골라 쓴다."""
        now, worst = self._value(r), self._worst(r).strip("()")
        return f"{worst}, 지금 {now}" if worst and not worst.endswith(f" {now}") else f"지금 {now}"

    def _worse(self, r: Ring) -> str:
        """나빠지는 중인가. 이상한 값을 앞뒤 절반으로 나눠 견준다. 값은 늘 흔들리니, 흔들리는 폭보다 뚜렷할 때만 말한다."""
        half = len(r.seen) // 2
        if r.kind not in PART or half < 3:
            return ""
        values, limit, unit = [v for _, v in r.seen], self.detector.limit(r.id, r.kind), PART[r.kind].unit
        first, last = values[:half], values[-half:]
        off = [abs(mean(part) - limit) for part in (first, last)]               # 평소 범위에서 얼마나 벗어났나
        shake = ((variance(first) + variance(last)) / half) ** .5
        if off[1] < 1.15 * off[0] or off[1] - off[0] < 1.3 * shake:
            return ""
        return f"갈수록 더 벗어남(앞 절반 평균 {mean(first):.1f}{unit}, 뒤 절반 평균 {mean(last):.1f}{unit})"

    def phases(self, eid: int, start: datetime, end: datetime | None = None) -> str:
        """그동안 어느 상의 전압이 벗어났나. 한 상만 벗어났는지 세 상이 함께 벗어났는지에 따라 까닭이 다르다."""
        lo, hi = self._limits(eid, VOLT)
        found: dict[str, list[str]] = {}
        for name, values in zip("RST", zip(*(r[VOLT.cells] for r in self.rows(eid, start, end)))):
            if lo <= min(values) and max(values) <= hi:
                how = "평소 범위 안"
            else:
                how = "낮음" if max(values) < lo else "높음" if min(values) > hi else "벗어났다 돌아왔다 함"
            found.setdefault(how, []).append(f"{name}상")
        if len(found) == 1:
            return f"세 상이 모두 {how}"
        fine = found.pop("평소 범위 안", [])
        out = [f"{'과 '.join(names)}{'만' if len(fine) == 2 else '은'} {how}" for how, names in found.items()]
        return ", ".join(out + ([f"{'과 '.join(fine)}은 평소 범위 안"] if fine else []))

    def power(self, eid: int, start: datetime, end: datetime | None = None) -> float | None:
        """그동안 돌고 있을 때의 평균 전력."""
        values = [r[KW] for r in self.rows(eid, start, end) if r[KW] >= STOPPED_KW]
        return mean(values) if values else None

    @staticmethod
    def _than(now: float, was: float) -> str:
        """앞 5분의 몇 배인지. 전력은 평소에도 흔들리니 조금 다른 것은 비슷하다고 한다."""
        return f"앞 5분 평균 {was:.1f}kW" + (f"의 {now / was:.1f}배" if abs(now / was - 1) > .4 else "와 비슷함")
