"""리포트를 쓰는 쪽. 쌓이는 파일을 뒤따라 읽다가 때가 되면 LLM에게 물어 리포트를 남긴다.

    uv run python project/digital-twin/report.py        # app.py를 켠 채로, 터미널을 하나 더 열어서

쓰는 것은 세 가지다.
  1. 이상 리포트: 이상한 값이 두 번 이어지면 무엇이 문제이고 무엇부터 할지
  2. 조치 확인: 조치했다고 알리면 그 뒤 30초의 값을 보고 정말 돌아왔는지. 아무도 안 알려도 값이 돌아오면 스스로 확인한다
  3. 10분 리포트: 10분마다 쓴 전기와 이상을 한 장으로

한 설비에 난 일은 한 사건(Case)으로 잇는다. 과전류가 이어지다 멈추면 새 사건이 아니라 같은 사건의 다음 일이다.
조치했다는 말은 믿지 않는다. 그 설비의 값이 모두 돌아와야 사건을 닫는다.
정상 작업이라는 말은 믿는다. 그 설비의 사건을 조용히 닫는다. 안전 한계를 넘으면 그때는 다시 쓴다.

일은 이렇게 나눴다.
  detect.py    값에서 이상을 잡는다
  report.py    언제 무엇을 쓸지 정한다 (이 파일)
  facts.py     LLM에게 보여 줄 숫자를 계산해 문장으로 만든다
  writer.py    LLM에게 묻고, 답을 검사한다. 근거는 대응 요령(playbook.md)이다

보는 것은 쌓인 값과, 사람이 정상 작업이라고 알려 준 기록(works.py)뿐이다. 누가 건드렸는지 모른다. control.py도 정답표도 읽지 않는다.
LLM이 안 되거나 엉뚱하게 답하면 대응 요령을 그대로 옮긴다.
다 쓴 것은 data/fake/power_reports.jsonl에 한 줄씩 붙인다. app.py가 그 파일을 읽어 화면의 종으로 보낸다.
화면 프로그램은 누구나 접속하므로 API 키를 모른다. 키는 바깥에서 닿을 수 없는 이 프로그램만 읽는다.
"""
from __future__ import annotations

import csv
import json
import os
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from pathlib import Path

import writer
from facts import STEP, WHAT, Facts, Ring
from place import HERE, OUT, profile
from score import KIND
from works import Works

REPORTS = OUT.parent / "power_reports.jsonl"        # 여기에 쓴다. app.py가 읽는다
CLAIMS = OUT.parent / "power_claims.jsonl"          # 조치했다고 알린 것. app.py가 쓴다
WATCHING = OUT.parent / ".power_watching"           # 화면을 보는 사람이 있으면 app.py가 고친 시각을 새로 한다

KST = timezone(timedelta(hours=9))
SPAN = timedelta(minutes=float(os.environ.get("TWIN_SPAN", "10")))      # 몇 분마다 묶을지
TOGETHER = 3                        # 이만큼의 설비가 함께 같은 이상이면 한 장으로 쓴다
LOOK = 6                            # 조치를 확인할 때 보는 값의 수(30초)
SETTLE = timedelta(seconds=15)      # 경보가 풀린 뒤 이만큼 더 조용하면 아무도 안 알려도 스스로 확인한다
CAREFUL = timedelta(minutes=1)      # 확인하고 닫았는데 또 난 것이면 더 오래 지켜본다
QUIET = timedelta(minutes=3)        # 한 사건에서 같은 설비의 같은 이상은 이 안에 다시 쓰지 않는다
RECENT = timedelta(minutes=10)      # 이 안에 닫은 사건과 같은 이상이면 '다시 났다'고 적는다
PER_DAY = int(os.environ.get("TWIN_CALLS", "300"))      # LLM을 하루에 부르는 횟수. Gemini 무료 한도(하루 500번)를 다른 일과 나눠 쓴다
IDLE = 600                          # 초. 이만큼 아무도 보고 있지 않으면 LLM을 부르지 않는다
RULE = "대응 요령"


# -- 파일 읽기 --
class Tail:
    """뒤에 붙기만 하는 파일에서 새로 붙은 줄만 읽는다. 쓰다 만 끝줄은 다음에 읽는다."""

    def __init__(self, path: Path, skip: bool = False):
        self.path, self.at = path, path.stat().st_size if skip and path.exists() else 0

    def lines(self) -> list[str]:
        if not self.path.exists():
            return []
        with open(self.path, "rb") as f:
            if self.path.stat().st_size < self.at:      # 파일이 새로 시작됐다
                self.at = 0
            f.seek(self.at)
            data = f.read()
        whole = data[: data.rfind(b"\n") + 1]
        self.at += len(whole)
        return whole.decode("utf-8-sig", errors="replace").splitlines()

    def records(self) -> list[dict]:
        """한 줄에 JSON 하나인 파일. 쓰다가 꺼져 깨진 줄은 건너뛴다."""
        out = []
        for line in self.lines():
            try:
                out.append(json.loads(line))
            except ValueError:
                print(f"{self.path.name}의 깨진 줄을 건너뜁니다.", file=sys.stderr, flush=True)
        return out


class Meter:
    """5초마다 13줄씩 쌓이는 값을 한 묶음씩 읽는다. 날짜가 바뀌면 새 파일로 넘어간다."""

    def __init__(self, folder: Path, machines: int):
        self.folder, self.machines, self.tail, self.ts, self.rows = folder, machines, None, "", []

    def read(self) -> list[tuple[datetime, list[list]]]:
        out = self._take()                              # 어제 파일에 남은 줄부터 마저 읽는다
        newest = max(self.folder.glob("power_5s_*.csv"), default=None)
        if newest and (not self.tail or newest != self.tail.path):
            self.tail = Tail(newest)
            out += self._take()
        return out

    def _take(self) -> list[tuple[datetime, list[list]]]:
        out = []
        for r in csv.reader(self.tail.lines() if self.tail else []):
            if len(r) != 13 or not r[0].isdigit() or r[2] < self.ts:        # 머리글이거나 이미 지난 값
                continue
            if r[2] != self.ts:
                self.ts, self.rows = r[2], []
            self.rows.append([int(r[0]), *map(float, r[3:])])
            if len(self.rows) == self.machines:
                out.append((datetime.fromisoformat(self.ts), self.rows))
        return out


# -- 사건 --
@dataclass(eq=False)
class Case:
    """사건 하나. 보통은 설비 한 대, 여러 대가 함께 이상해졌으면 그 설비들. 돌아온 것을 확인하면 닫는다."""
    ids: list[int]
    rings: list[Ring] = field(default_factory=list)                     # 이 사건에서 울린 경보. 울린 차례대로
    told: dict[tuple, datetime] = field(default_factory=dict)           # (설비, 이상, 급한지) -> 리포트를 쓴 때
    actions: list[str] = field(default_factory=list)                    # 마지막 리포트가 알려 준 할 일
    later: list[str] = field(default_factory=lambda: ["까닭을 찾아 설비 이력에 적습니다"])     # 돌아온 뒤에 할 일
    said: datetime | None = None                                        # 작업자가 조치했다고 마지막으로 알린 때
    look: datetime | None = None                                        # 그래서 값을 보고 확인할 때
    quiet: datetime | None = None                                       # 이상한 것이 다 없어진 때
    settle: timedelta = SETTLE                                          # 그때부터 얼마나 더 지켜보고 스스로 확인할지
    closed: datetime | None = None                                      # 돌아온 것을 확인하고 닫은 때


class Desk:
    """값을 받아 보다가, 쓸 때가 되면 리포트를 쓴다."""

    def __init__(self, profile: dict):
        self.facts = Facts(profile, keep=int(3 * SPAN.total_seconds() / STEP))
        self.names, self.book = self.facts.names, writer.Playbook(HERE / "playbook.md")
        self.cases: list[Case] = []                 # 아직 돌아온 것을 확인하지 못한 사건. 한 설비에 하나뿐이다
        self.past: dict[int, Case] = {}             # 설비마다 마지막으로 닫은 사건
        self.works, self.saved = Works(OUT.parent), 0       # 정상 작업의 기록과, 마지막으로 읽은 때
        self.ready = False                          # 켜기 전에 쌓인 값을 다 읽었는지
        self.pool, self.asking, self.lock = ThreadPoolExecutor(4), ThreadPoolExecutor(4), threading.Lock()
        # 전에 쓴 리포트를 읽어 번호와 10분 묶음을 이어 간다. 쓰다가 꺼져 잘린 끝줄은 지운다
        tail = Tail(REPORTS)
        self.old = tail.records()
        if REPORTS.exists() and tail.at < REPORTS.stat().st_size:
            os.truncate(REPORTS, tail.at)
        self.no = max((r["no"] for r in self.old), default=0)
        self.until = max((datetime.fromisoformat(r["to"]) for r in self.old if r["type"] == "period"), default=None)
        self.day = f"{datetime.now(KST):%Y-%m-%d}"
        self.asked = sum(r["at"][:10] == self.day and r["by"] != RULE for r in self.old)        # 오늘 LLM을 부른 횟수

    # -- 값 받기 --
    def see(self, ts: datetime, rows: list[list]) -> None:
        """값 한 묶음. 켜기 전에 쌓인 것이면 넣기만 하고, 새로 온 것이면 쓸 것이 있는지 본다."""
        if not self.ready:
            self.works.replay(self.facts.detector, ts)          # 그때 정상 작업이라고 알려 준 것까지 되살린다
        self.facts.see(ts, rows)
        if self.ready:
            self._follow()
            self._confirm()
            self._bundle()

    def learn(self) -> None:
        """사람이 정상 작업이라고 알려 준 것이 바뀌었으면 받아들인다. 그래서 꺼진 이상은 조용히 닫는다. 확인도 하지 않는다."""
        saved = self.works.now.stat().st_mtime_ns if self.works.now.exists() else 0
        if saved == self.saved:
            return
        self.saved = saved
        normal = {r.id for r in self.facts.learn(self.works.saved())}
        for case in self.cases:
            case.ids = [i for i in case.ids if i not in normal]
            case.rings = [r for r in case.rings if r.id not in normal]
        self.cases = [case for case in self.cases if case.ids]

    def resume(self) -> None:
        """쌓여 있던 값을 다 읽었다. 이미 리포트를 쓴 이상이 아직 이어지고 있으면 사건만 이어 간다. 거슬러 쓰지 않는다."""
        self.learn()
        self.ready = True
        for old in reversed([r for r in self.old if r["type"] == "incident"][-50:]):
            rings = [r for r in self.facts.rings if r.key in old["alarms"]]
            if any(r in self.facts.on.values() for r in rings) and not any(self._case(eid) for eid in old["ids"]):
                self.cases.append(Case(old["ids"], rings, {(r.id, r.kind, r.grade): r.start for r in rings}, old["actions"]))
                for r in rings:
                    r.told = r.grade

    def claim(self, key: str) -> None:
        """작업자가 조치했다고 알렸다. 이제부터 30초의 값을 보고 확인한다."""
        ring = next((r for r in reversed(self.facts.rings) if r.key == key), None)
        if not ring:
            return
        case = self._case(ring.id)
        if not case:                                # 이미 확인하고 닫은 사건이다. 물었으니 한 번 더 봐 준다
            case = Case([ring.id], [ring])
            self.cases.append(case)
        case.said = self.facts.now
        case.look = case.said + timedelta(seconds=LOOK * STEP)

    def _case(self, eid: int) -> Case | None:
        """이 설비에 열려 있는 사건."""
        return next((c for c in self.cases if eid in c.ids), None)

    # -- 1. 이상 리포트 --
    def _follow(self) -> None:
        """새로 울린 경보를 사건에 잇는다. 열린 사건이 없는 설비면 새 사건을 연다."""
        fresh = [r for r in self.facts.on.values() if r.due]
        for r in fresh:
            r.told = r.grade
        alone = [r for r in fresh if not self._case(r.id)]
        for case in self.cases:
            if more := [r for r in fresh if r.id in case.ids]:
                self._add(case, more, case)
        for group in self._groups(alone):
            ids = list(dict.fromkeys(r.id for r in group))
            case = Case(ids)
            self.cases.append(case)
            self._add(case, group, self.past.get(ids[0]))

    @staticmethod
    def _groups(rings: list[Ring]) -> list[list[Ring]]:
        """여러 대가 함께 같은 이상이면 한 묶음으로, 나머지는 설비마다 한 묶음으로."""
        kinds = [[r for r in rings if r.kind == kind] for kind in dict.fromkeys(r.kind for r in rings)]
        many = [group for group in kinds if len(group) >= TOGETHER]
        rest = [r for r in rings if not any(r in group for group in many)]
        return many + [[r for r in rest if r.id == i] for i in dict.fromkeys(r.id for r in rest)]

    def _add(self, case: Case, new: list[Ring], before: Case | None) -> None:
        """새로 울린 것을 사건에 붙이고 리포트를 쓴다. 방금 쓴 것과 같은 이상이면 쓰지 않는다. 단 고쳤다던 것이 또 났으면 다시 쓴다."""
        now, again = self.facts.now, self._again(before, new[0]) if before else ""
        if again:
            case.told.clear()
            case.settle = SETTLE if before is case else CAREFUL
        case.rings += [r for r in new if r not in case.rings]
        if all(now - case.told.get((r.id, r.kind, r.grade), datetime.min) < QUIET for r in new):
            return
        case.told |= {(r.id, r.kind, r.grade): now for r in new}
        rings = list(case.rings)
        self._post(new, self.incident, case, new, rings, self.facts.incident(new, rings, again))

    @staticmethod
    def _again(before: Case, r: Ring) -> str:
        """앞에서 조치했거나 돌아온 것을 확인한 이상이 또 났으면 그 말. LLM이 '조치가 덜 됐다'고 볼 수 있게 한다."""
        same = [p for p in before.rings if (p.id, p.kind) == (r.id, r.kind)]
        if not same or r in same or (before.closed and r.start - before.closed > RECENT):
            return ""
        said = f"작업자가 {before.said:%H:%M:%S}에 조치했다고 알렸고 " if before.said and before.said > same[-1].start else ""
        if before.closed:
            return f"{said}{before.closed:%H:%M:%S}에 값이 돌아온 것까지 확인했는데, 같은 이상이 다시 남"
        if r.kind != "stopped" and any(p.kind == "stopped" and p.id == r.id and p.start > same[-1].start for p in before.rings):
            return f"{said}멈췄던 설비를 다시 켰는데, 같은 이상이 또 남"
        return f"{said}그 뒤에 같은 이상이 다시 남" if said else ""

    # -- 2. 조치 확인 --
    def _confirm(self) -> None:
        """조치했다고 알린 지 30초가 됐거나, 아무도 안 알렸는데 값이 돌아왔으면 확인한다."""
        now = self.facts.now
        for case in list(self.cases):
            fine = not self.facts.still(case.ids)       # 이 사건의 경보만이 아니라, 그 설비에서 이상한 것이 하나도 없어야 한다
            case.quiet = (case.quiet or now) if fine else None
            if case.look:
                due = now >= case.look
            else:
                due = fine and now - case.quiet >= case.settle
            if not due:
                continue
            rings = list(case.rings)
            self._post(rings, self.check, case, rings, self.facts.was(rings), self.facts.after(case.ids, rings, LOOK), fine, case.said if case.look else None)
            case.look = None                            # 아직이면 사건은 열린 채로 남고, 나중에 정말 돌아오면 스스로 확인한다
            if fine:
                case.closed = now
                self.cases.remove(case)
                self.past |= {eid: case for eid in case.ids}

    # -- 3. 10분 리포트 --
    def _bundle(self) -> None:
        """다 채워진 10분이 있으면 묶는다. 0시부터 10분씩 자른다."""
        now = self.facts.now
        midnight = now.replace(hour=0, minute=0, second=0)
        end = midnight + (now - midnight) // SPAN * SPAN
        if self.until and self.until >= end:
            return
        self.until = end
        if numbers := self.facts.window(end - SPAN, end):
            self._post([], self.period, end - SPAN, end, numbers, self.facts.period(end - SPAN, end, numbers))

    # -- 쓰기 --
    def _ask(self, kind: str, agree=None, **parts) -> tuple[dict, str] | None:
        """LLM으로 써 본다. 부르지 않기로 했거나 안 되면 None."""
        with self.lock:
            if (today := f"{datetime.now(KST):%Y-%m-%d}") != self.day:
                self.day, self.asked = today, 0
            watched = WATCHING.exists() and time.time() - WATCHING.stat().st_mtime < IDLE
            if not watched or self.asked >= PER_DAY:
                return None
            self.asked += 1
        try:        # 붐벼서 오래 걸리면 기다리지 않는다. 늦은 리포트보다 바로 나오는 대응 요령이 낫다
            return self.asking.submit(writer.ask, kind, agree, **parts).result(writer.PATIENCE), writer.model_name()
        except Exception as e:      # noqa: BLE001 - LLM이 어떻게 안 되든 리포트는 대응 요령으로 나간다
            print(f"LLM으로 쓰지 못해 대응 요령을 옮깁니다: {type(e).__name__}: {str(e)[:160]}", file=sys.stderr, flush=True)
            return None

    def _who(self, ids: list[int]) -> str:
        return self.names[ids[0]] if len(ids) == 1 else f"{len(ids)}대"

    def incident(self, case: Case, new: list[Ring], rings: list[Ring], facts: list[str]) -> dict:
        ids = list(dict.fromkeys(r.id for r in new))
        names = self.book.pick(new, rings, together=len(ids) >= TOGETHER)
        plain = self.book.tips(names[0])
        case.later = plain.pop("later")
        machine = [f"{what}: {self.book.machines[what]}" for what in dict.fromkeys(WHAT[eid] for eid in ids)]
        got = self._ask("incident", facts=facts, tips=self.book.text(names), machine=machine)
        body, by = got or ({"title": f"{self._who(ids)} {KIND[new[0].kind]}", **plain}, RULE)
        case.actions = body["actions"]
        keys = list(dict.fromkeys(r.key for r in rings if r.id in ids))     # 앞의 경보도 함께 넣어, 화면이 옛 리포트 대신 이것을 보여 준다
        return {"type": "incident", "ids": ids, "alarms": keys, **body, "facts": facts, "by": by}

    def check(self, case: Case, rings: list[Ring], was: list[str], after: list[str], fine: bool, said: datetime | None) -> dict:
        ids, truth = list(dict.fromkeys(r.id for r in rings)), writer.BACK if fine else writer.NOT_YET
        claim = f"작업자가 {said:%H:%M:%S}에 조치했다고 알렸습니다." if said else "조치했다고 알린 사람은 없습니다. 이상한 값이 없어져서 확인합니다."

        def agree(answer: dict) -> str | None:
            """LLM의 판정이 코드가 잰 것과 어긋나면 그 까닭."""
            return None if answer["verdict"] == truth else f"값을 재 보면 '{truth}'입니다. [그 뒤의 값]을 다시 보세요"
        got = self._ask("check", agree, who=", ".join(map(self.facts.called, ids)), was=was, told=case.actions or ["없음"], later=case.later, claim=claim, now=after)
        body, by = got or (self._plain_check(case, f"{self._who(ids)} {KIND[rings[-1].kind]}", after, fine), RULE)
        body.pop("verdict", None)
        if len(ids) == 1 and self._who(ids) not in body["title"]:
            body["title"] = f"{self._who(ids)}, {body['title']}"
        return {"type": "check", "ids": ids, "alarms": list(dict.fromkeys(r.key for r in rings)), "ok": fine, "claimed": bool(said),
                **body, "facts": [*was, claim, *after], "by": by}

    @staticmethod
    def _plain_check(case: Case, what: str, after: list[str], fine: bool) -> dict:
        if fine:
            return {"title": f"{what}, 돌아왔습니다", "result": f"지난 {LOOK * STEP}초의 값이 모두 평소와 같습니다. 이상한 것이 없습니다.",
                    "actions": case.later, "watch": "같은 이상이 다시 나는지 봅니다."}
        return {"title": f"{what}, 아직입니다", "result": f"지난 {LOOK * STEP}초에도 이상한 값이 나왔습니다. {after[0]}.",
                "actions": case.actions[:3] or ["앞의 할 일을 처음부터 다시 봅니다"], "watch": "값이 평소 범위로 돌아오는지 봅니다."}

    def period(self, start: datetime, end: datetime, numbers: dict, facts: list[str]) -> dict:
        when = f"{start:%H:%M}부터 {end:%H:%M}까지"
        body, by = self._ask("period", when=when, facts=facts) or (self._plain_period(when, numbers), RULE)
        return {"type": "period", "from": start.isoformat(), "to": end.isoformat(), "numbers": numbers, **body, "by": by}

    @staticmethod
    def _plain_period(when: str, numbers: dict) -> dict:
        long = [f"{a['name']} {a['kind']}" for a in numbers["alarms"] if a["secs"] > STEP]
        told = [f"이어진 이상은 {', '.join(long[:3])}입니다." if long else "이어진 이상은 없었습니다."]
        told += [f"{x['name']}: 정상 작업이라고 알려 줘서 {x['kind']} 기준을 {x['limit']:g}까지 넓혔습니다." for x in numbers["learned"][:2]]
        return {"title": f"이상 {len(long)}가지가 이어졌습니다" if long else "큰 이상이 없었습니다", "summary": f"{when} {numbers['kwh']}kWh를 썼습니다. {' '.join(told)}",
                "points": [], "actions": [], "next": "같은 설비에서 이상이 되풀이되는지 봅니다."}

    def _post(self, rings: list[Ring], make, *args) -> None:
        """따로 쓰고, 다 되면 파일에 붙인다. LLM을 기다리는 동안에도 값은 계속 읽는다."""
        def excused() -> bool:
            """그사이 사람이 모두 정상 작업이라고 했다. 내보내지 않는다."""
            return bool(rings) and {r.id for r in rings if r.excused} == {r.id for r in rings}

        def write() -> None:
            if excused():
                return
            t0 = time.monotonic()
            try:
                r = make(*args)
            except Exception as e:      # noqa: BLE001 - 한 장을 못 써도 다음 것은 쓴다
                print(f"리포트를 쓰지 못했습니다: {type(e).__name__}: {e}", file=sys.stderr, flush=True)
                return
            if excused():
                return
            with self.lock:
                self.no += 1
                r = {"no": self.no, "at": f"{datetime.now(KST):%Y-%m-%dT%H:%M:%S}", **r, "secs": round(time.monotonic() - t0, 1)}
                with open(REPORTS, "ab") as f:
                    f.write((json.dumps(r, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8"))
            print(f"{r['at'][11:]} {r['type']} {r['title']} ({r['by']}, {r['secs']}초)", flush=True)
        self.pool.submit(write)


def main() -> None:
    desk = Desk(profile())
    meter, claims = Meter(OUT, len(desk.names)), Tail(CLAIMS, skip=True)
    print(f"리포트 담당: {OUT} 를 읽어 {REPORTS.name} 에 씁니다. 모델은 {writer.MODEL}", flush=True)
    while True:
        if desk.ready:
            desk.learn()
        for ts, rows in meter.read():
            desk.see(ts, rows)
        if not desk.ready and desk.facts.ticks:     # 쌓여 있던 것을 다 읽었다. 여기부터 쓴다
            desk.resume()
        for c in claims.records():
            desk.claim(c["key"])
        time.sleep(0.4)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:                       # Ctrl + C
        os._exit(0)
