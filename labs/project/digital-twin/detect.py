"""이상을 잡는 쪽. 흘러나온 값만 보고, 평소 범위와 견준다.

사람이 설비를 건드렸는지는 모른다. control.py를 부르지 않고 정답표도 읽지 않는다.
그래서 파일에 쌓인 값을 다시 넣으면 똑같은 경보가 나온다(score.py가 그렇게 채점한다).

보는 것은 세 가지다.
  1. 범위: 전압, 전류, 역률이 평소 범위를 벗어났나
  2. 멈춤: 전력이 0에 가까운가
  3. 굳음: 값이 5초마다 조금씩 달라져야 하는데 똑같은 값이 되풀이되나 (범위만 봐서는 못 잡는다)

평소 범위는 실제 데이터에서 배운 것(profile.json)에서 시작해, 설비마다 따로 자란다.
사람이 '정상 작업'이라고 알려 주면 그 작업 동안의 값을 보고 그 설비의 범위를 넓힌다.
  - 아무도 알려 주지 않으면 넓히지 않는다. 저절로 넓히면 진짜 고장도 며칠 뒤에는 정상이 된다.
  - 넓혀도 안전 한계(SAFE)는 넘지 않는다. 그래서 무엇을 배웠든 큰 사고는 잡는다.
"""
from __future__ import annotations

from datetime import datetime

STOPPED_KW = 0.05
SAME = 3                    # 똑같은 값이 이만큼 이어지면 센서가 굳은 것으로 본다
CALM = 3                    # 평소 값이 이만큼 이어지면 경보를 푼다(15초)
AGAIN = 60                  # 초. 풀린 지 얼마 안 돼 또 울리면 같은 경보로 본다
# 정상 작업이라고 해도 넘으면 울리는 한계. 전압은 표준전압 220V의 허용 오차(13V)다.
# 전류와 역률은 이 예제에서 정한 값이다. 실제 현장에서는 설비 명판의 정격을 넣는다.
SAFE = {"voltage_high": 233, "voltage_low": 207, "current_high": 45, "current_low": 3, "power_factor": 70}
ROOM = 5                    # 배울 때 두는 여유. 적게 봤으면 넉넉히, 많이 봤으면 바짝 붙는다


def beyond(kind: str, value: float, limit: float) -> bool:
    """한계를 벗어났나. 이름이 high로 끝나면 위쪽, 나머지는 아래쪽 한계다."""
    return value > limit if kind.endswith("high") else value < limit


def measure(row: list) -> dict[str, float]:
    """한 줄(설비 번호, 전압 3, 전류 3, 전력, 역률, ...)에서 한계와 견줄 값."""
    return {"voltage_high": max(row[1:4]), "voltage_low": min(row[1:4]), "current_high": max(row[4:7]), "current_low": min(row[4:7]), "power_factor": row[8]}


class TooFar(ValueError):
    """안전 한계를 넘었거나 값이 굳어서 정상이라고 배울 수 없다."""


class Detector:
    def __init__(self, profile: dict):
        (v_lo, v_hi), (a_lo, a_hi), pf = profile["voltage"], profile["current"], profile["power_factor"]
        self.usual = {"voltage_high": v_hi, "voltage_low": v_lo, "current_high": a_hi, "current_low": a_lo, "power_factor": pf[0]}
        self.learned: dict[int, dict[str, float]] = {}      # 설비 -> 정상 작업에서 배워 넓힌 한계
        self.works: dict[int, dict] = {}                    # 작업 중인 설비 -> {"since", "until", "seen"}
        self.news: list[dict] = []                          # 배운 것이 바뀐 일. 가져간 쪽이 비운다
        self.open: dict[tuple, dict] = {}           # 울리고 있는 경보: (설비, 종류) -> 경보
        self.closed: dict[tuple, dict] = {}         # 마지막으로 풀린 경보
        self.same: dict[int, list] = {}             # 설비 -> [마지막 값, 되풀이된 횟수]
        self.odd: dict[int, list] = {}              # 이번 값에서 이상한 것: 설비 -> [(종류, 값)]
        self.ts: datetime | None = None             # 마지막으로 본 값의 시각
        self.count = 0

    # ── 잡기 ──
    def limit(self, eid: int, kind: str) -> float:
        """이 설비의 지금 한계."""
        return self.learned.get(eid, {}).get(kind, self.usual[kind])

    def look(self, row: list) -> list[tuple[str, float]]:
        """한 줄에서 이상한 것을 찾는다."""
        eid, kw, work = row[0], row[7], self.works.get(row[0])
        seen = self.same.get(eid)
        if seen and seen[0] == row[1:9]:
            seen[1] += 1
        else:
            seen = self.same[eid] = [row[1:9], 1]
        if kw < STOPPED_KW:
            return [] if work else [("stopped", kw)]        # 작업하느라 세워 둔 것은 이상이 아니다
        values = measure(row)
        out = [(k, v) for k, v in values.items() if beyond(k, v, SAFE[k] if work else self.limit(eid, k))]
        if seen[1] >= SAME:
            out.append(("stuck", seen[1]))
        if work and not out:
            for k, v in values.items():                     # 나중에 배우려고 가장 멀리 간 값과 그 반대쪽 끝을 적어 둔다
                lo, hi, n = work["seen"].get(k, (v, v, 0))
                work["seen"][k] = [min(lo, v), max(hi, v), n + 1]
        return out

    def see(self, ts: datetime, rows: list[list]) -> tuple[list[dict], list[dict]]:
        """5초마다 새 값을 받는다. 새로 울린 경보와 풀린 경보를 돌려준다."""
        for eid in [i for i, w in self.works.items() if ts >= w["until"]]:
            self.finish(eid)
        self.ts = ts
        self.odd = {r[0]: found for r in rows if (found := self.look(r))}
        opened, over = [], []
        for eid, found in self.odd.items():
            if work := self.works.pop(eid, None):           # 작업 중에 안전 한계를 넘었거나 값이 굳었다. 배우던 것을 버린다
                self._tell(eid, "danger", work["since"], {k: SAFE[k] for k, _ in found if k in SAFE})
            for kind, value in found:
                key, alarm = (eid, kind), self.open.get((eid, kind))
                if not alarm:
                    alarm = self.closed.pop(key, None)
                    if alarm and (ts - alarm["end"]).total_seconds() <= AGAIN:
                        alarm["end"], alarm["since"] = None, ts
                    else:
                        self.count += 1             # seen: 이상한 값을 본 시각들. 채점할 때 쓴다
                        alarm = {"no": self.count, "id": eid, "kind": kind, "start": ts, "since": ts, "end": None, "seen": [], "worst": value}
                        opened.append(alarm)
                    self.open[key] = alarm
                alarm["value"], alarm["calm"] = round(value, 2), 0
                if beyond(kind, value, alarm["worst"]):
                    alarm["worst"] = value
                alarm["seen"].append(ts)
        for key, alarm in list(self.open.items()):
            if any(kind == key[1] for kind, _ in self.odd.get(key[0], ())):
                continue
            alarm["calm"] += 1
            if alarm["calm"] >= CALM:
                alarm["end"] = ts
                self.closed[key] = self.open.pop(key)
                over.append(alarm)
        return opened, over

    # ── 정상 작업 배우기 ──
    def work(self, eid: int, until: datetime) -> None:
        """사람이 정상 작업이라고 알려 줬다. 울리던 경보를 끄고, until까지 이 설비의 값을 보며 배운다."""
        for (i, kind), alarm in self.open.items():
            if i == eid and (kind == "stuck" or kind in SAFE and beyond(kind, alarm["worst"], SAFE[kind])):
                raise TooFar(kind)
        if eid not in self.works:
            self.quiet(eid, self.ts)
            self._tell(eid, "start", self.ts, {})
        self.works[eid]["until"] = until

    def finish(self, eid: int) -> None:
        """작업이 끝났다. 평소 범위 밖으로 나갔던 값까지 정상으로 넓힌다."""
        found, work = {}, self.works.pop(eid)
        for kind, (lo, hi, n) in work["seen"].items():
            far = hi if kind.endswith("high") else lo
            if beyond(kind, far, self.limit(eid, kind)):
                room = (hi - lo) * ROOM / n                 # 몇 번 못 봤으면 더 큰 값도 나올 수 있다
                far = min(far + room, SAFE[kind]) if kind.endswith("high") else max(far - room, SAFE[kind])
                found[kind] = round(far, 1)
        if found:
            self.learned[eid] = {**self.learned.get(eid, {}), **found}
        self._tell(eid, "learned" if found else "end", work["since"], found)

    def forget(self, eid: int) -> None:
        """배운 것을 지우고 처음 기준으로 돌아간다."""
        self.works.pop(eid, None)
        self.learned.pop(eid, None)
        self._tell(eid, "forget", self.ts, {})

    def quiet(self, eid: int, since: datetime) -> list[dict]:
        """작업 중으로 적고, 울리던 경보를 끈다."""
        self.works[eid] = {"since": since, "until": datetime.max, "seen": {}}
        out = [self.open.pop(key) for key in list(self.open) if key[0] == eid]
        for alarm in out:
            alarm["end"], alarm["excused"] = since, True
        return out

    def _tell(self, eid: int, what: str, since: datetime, limits: dict) -> None:
        self.news.append({"id": eid, "what": what, "since": since, "at": self.ts, "limits": limits})

    # ── 저장하고 되살리기 ──
    def save(self) -> dict:
        """배운 것. 파일에 적어 두면 껐다 켜도 남고, 리포트 담당도 같은 기준을 쓴다."""
        return {"learned": self.learned, "works": {i: {"since": w["since"].isoformat(), "until": w["until"].isoformat()} for i, w in self.works.items()}}

    def load(self, saved: dict) -> list[dict]:
        """save()로 적은 것을 되살린다. 그사이 작업을 시작한 설비에서 울리던 경보는 끄고 돌려준다."""
        self.learned = {int(i): dict(limits) for i, limits in saved["learned"].items()}
        works, out = {int(i): w for i, w in saved["works"].items()}, []
        for eid in [i for i in self.works if i not in works]:
            del self.works[eid]
        for eid, w in works.items():
            if eid not in self.works:                       # 이미 알고 있던 작업이면 그동안 본 값을 지킨다
                out += self.quiet(eid, datetime.fromisoformat(w["since"]))
            self.works[eid]["until"] = datetime.fromisoformat(w["until"])
        return out
