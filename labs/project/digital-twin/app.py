"""전력 디지털트윈: 설비 13대의 전력을 5초마다 만들어 쌓고, 3D 공장 화면에 바로 보낸다.

    uv run python project/digital-twin/app.py      # http://127.0.0.1:7862

- 값은 실제 데이터에서 배운 규칙(profile.json)으로 만든 가짜다.
- 화면에서 사람이 설비를 건드리면(control.py) 그 설비의 값이 달라진다. 가끔은 저절로도 이상이 난다(trouble.py).
- 이상은 탐지기(detect.py)가 값만 보고 잡는다. 건드린 것을 탐지기에 알려 주지 않는다.
- 까닭과 할 일을 쓰는 것은 따로 도는 report.py다. 여기서는 그 리포트를 받아 화면에 보내기만 한다.
- data/fake/power/power_5s_날짜.csv 에 13줄씩 이어 쓴다. 칸은 실제 5초 데이터와 같다.
- 껐다 켜면 마지막 줄의 누적 전력량에서 이어 간다.
"""
from __future__ import annotations

import asyncio
import csv
import fcntl
import json
import os
import random
import sys
import time
from bisect import bisect_left
from collections import deque
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from control import KEEP as HOLD, LIMITS, Controls, Refused, check, props_of
from detect import SAFE, Detector, TooFar
from place import HERE, OUT, ROOT, profile
from score import grade, hit, seconds
from trouble import Trouble, settings
from works import Works

REPORTS, CLAIMS, WATCHING = (OUT.parent / n for n in ("power_reports.jsonl", "power_claims.jsonl", ".power_watching"))
HOST, PORT = os.environ.get("TWIN_HOST", "127.0.0.1"), int(os.environ.get("TWIN_PORT", "7862"))      # 도커 안에서는 HOST가 0.0.0.0 이어야 밖에서 열린다
MAX_SCREENS = 300           # 한꺼번에 몰려도 데이터 쌓기가 밀리지 않게
MAX_EACH = 100              # 한 주소에서 여는 화면. 한 사람이 자리를 다 차지하지 못하게. 교실 하나가 한 주소일 수 있어 넉넉히 둔다

KST = timezone(timedelta(hours=9))
STEP = 5            # 초. 실제 데이터와 같은 간격
KEEP = 120          # 화면에 처음 보내 줄 지난 기록(10분)
WORK = 600          # 초. 정상 작업이라고 알리면 이만큼 울리지 않고 배운다. '작업 끝'을 누르면 바로 끝난다
LOOK = 30           # 초. 조치했다고 알리면 리포트 담당이 이만큼 보고 확인한다
COLUMNS = ["equipment_id", "equipment", "ts", "voltageR", "voltageS", "voltageT", "currentR", "currentS", "currentT",
           "active_kw", "power_factor", "reactive_kvar", "accum_kwh"]


class Factory:
    """설비 13대. tick()을 부를 때마다 한 대에 한 줄씩 값을 만든다."""

    def __init__(self, profile: dict, rng: random.Random | None = None, control: Controls | None = None):
        self.p = profile
        self.rng = rng or random.Random()
        self.control = control
        self.kwh = {e["id"]: e["last_kwh"] for e in profile["equipment"]}   # 누적 전력량을 여기서부터 센다

    def tick(self, ts: datetime | None = None) -> list[list]:
        return [self._read(e, ts) for e in self.p["equipment"]]

    def _read(self, e: dict, ts: datetime | None) -> list:
        u, p, fault = self.rng.uniform, self.p, e["fault"]
        volt = [u(*p["voltage"]) for _ in range(3)]
        amp = [u(*p["current"]) for _ in range(3)]
        pf_range = p["power_factor"]
        if fault and self.rng.random() < fault["rate"]:     # 이상은 실제와 같은 설비에서 같은 비율로 나온다
            if fault["kind"] == "voltage":
                volt = [v - u(*fault["drop"]) for v in volt]
            else:
                pf_range = fault["range"]
        pfs = [u(*pf_range) for _ in range(3)]
        if self.control:                # 사람이 건드린 설비는 여기서 값이 달라진다
            volt, amp, pfs = self.control.apply(e["id"], ts, volt, amp, pfs)
        kva = sum(v * a for v, a in zip(volt, amp)) / 3 / 1000
        kw = kva * p["kw_per_kva"]
        self.kwh[e["id"]] += kw * STEP / 3600
        pf = sum(round(x, 2) for x in pfs) / 3
        row = [e["id"], *(round(x, 2) for x in volt + amp), round(kw, 5), round(pf, 6),
               round(kw * u(*p["kvar_per_kw"]), 5), round(self.kwh[e["id"]], 3)]
        return self.control.freeze(e["id"], row) if self.control else row


class Store:
    """하루에 파일 하나. 줄을 뒤에 붙이기만 한다."""

    def __init__(self, folder: Path, names: dict[int, str]):
        self.folder, self.names = folder, {i: n.replace(",", " ") for i, n in names.items()}       # 이름에 쉼표가 있으면 칸이 갈라진다
        folder.mkdir(parents=True, exist_ok=True)

    def path(self, ts: datetime) -> Path:
        return self.folder / f"power_5s_{ts:%Y-%m-%d}.csv"

    def append(self, ts: datetime, rows: list[list]) -> None:
        path = self.path(ts)
        text = "".join(f"{r[0]},{self.names[r[0]]},{ts:%Y-%m-%d %H:%M:%S},{','.join(map(str, r[1:]))}\n" for r in rows)
        if not path.exists() or path.stat().st_size == 0:
            text = "\ufeff" + ",".join(COLUMNS) + "\n" + text       # 엑셀에서 한글이 깨지지 않게
        self.folder.mkdir(parents=True, exist_ok=True)
        with open(path, "ab") as f:         # 한 번에 써서 13줄이 갈라지지 않게
            f.write(text.encode("utf-8"))

    def latest(self) -> list[tuple[datetime, list[list]]]:
        """가장 최근 파일을 읽는다. 쓰다가 꺼져 잘린 끝줄은 지운다."""
        files = sorted(self.folder.glob("power_5s_*.csv"))
        if not files:
            return []
        data = files[-1].read_bytes()
        whole = data[: data.rfind(b"\n") + 1]
        if len(whole) < len(data):
            with open(files[-1], "r+b") as f:
                f.truncate(len(whole))
        ticks: list[tuple[datetime, list[list]]] = []
        for r in csv.DictReader(whole.decode("utf-8-sig").splitlines()):
            ts = datetime.fromisoformat(r["ts"])
            if not ticks or ticks[-1][0] != ts:
                ticks.append((ts, []))
            ticks[-1][1].append([int(r["equipment_id"]), *(float(r[c]) for c in COLUMNS[3:])])
        return ticks


class Reports:
    """리포트 담당이 파일에 붙인 리포트를 읽는다. 여기서는 쓰지 않는다."""

    def __init__(self, path: Path):
        self.path, self.at, self.recent = path, 0, deque(maxlen=30)
        self.fresh()

    def fresh(self) -> list[dict]:
        """새로 붙은 것."""
        try:
            size = self.path.stat().st_size
        except OSError:
            return []
        if size < self.at:                          # 파일을 새로 시작했다
            self.at = 0
            self.recent.clear()
        if size == self.at:
            return []
        with open(self.path, "rb") as f:
            f.seek(self.at)
            data = f.read()
        whole = data[: data.rfind(b"\n") + 1]       # 쓰다 만 끝줄은 다음에
        self.at += len(whole)
        new = []
        for line in whole.splitlines():
            try:
                new.append(json.loads(line))
            except ValueError:                      # 쓰다가 꺼져서 깨진 줄은 건너뛴다
                continue
        self.recent.extend(new)
        return new


class Twin:
    """공장, 저장소, 탐지기, 보고 있는 화면들을 잇는다."""

    def __init__(self, profile: dict):
        self.profile = profile
        names = {e["id"]: e["name"] for e in profile["equipment"]}
        self.store = Store(OUT, names)
        self.control = Controls(names, OUT.parent)
        self.factory = Factory(profile, control=self.control)
        self.names, self.detector = names, Detector(profile)       # 건드린 것을 알려 주지 않는다. 받는 것은 배운 범위와 값뿐이다
        self.base = {e["id"]: e["last_kwh"] for e in profile["equipment"]}
        self.screens: dict[asyncio.Queue, str] = {}     # 보고 있는 화면 -> 어느 주소에서 왔나
        self.sent, self.first = 0, (None, "")           # 지금까지 보낸 수와, 처음 온 화면에 보낼 글
        self.reports = Reports(REPORTS)
        self.trouble = Trouble(self.control, list(names), every) if (every := settings()) else None
        self.claimed: dict[str, float] = {}         # 조치했다고 알린 경보 -> 알린 때
        self.error = ""
        self._new_day(None)
        ts, self.works = None, Works(OUT.parent)
        for ts, rows in self.store.latest():        # 쌓인 값을 다시 넣으면 경보도 똑같이 다시 나온다
            self.works.replay(self.detector, ts)
            self._remember(ts, rows)
            for r in rows:
                self.factory.kwh[r[0]] = r[-1]
        self.detector.ts = ts = ts or datetime.now(KST).replace(tzinfo=None, microsecond=0)
        self.detector.load(self.works.saved())
        self.detector.news.clear()
        self.control.recover(ts)
        for alarm in self.alarms:
            self._clock(alarm)

    def _new_day(self, day) -> None:
        self.day, self.lines, self.day_start, self.count = day, 0, {}, 0
        self.alarms: deque = deque(self.detector.open.values(), maxlen=400)      # 오늘 울린 경보
        if day is None:
            self.history: deque = deque(maxlen=KEEP)

    def _shown(self, row: list) -> list:
        """화면에 보낼 한 줄. 화면은 누구나 볼 수 있으므로 누적 전력량은 디지털트윈을 처음 켠 때부터 센다.
        파일의 누적값은 실제 계량기의 마지막 값에서 이어지는데, 실제 값은 밖으로 내보내지 않는다."""
        odd = self.detector.odd.get(row[0])
        return [*row[:-1], round(row[-1] - self.base[row[0]], 3), odd[0][0] if odd else ""]

    def _remember(self, ts: datetime, rows: list[list]) -> dict:
        if ts.date() != self.day:
            self._new_day(ts.date())
        self.lines += len(rows)
        for r in rows:
            self.day_start.setdefault(r[0], r[-1] - r[7] * STEP / 3600)
        opened, self.over = self.detector.see(ts, rows)
        self.alarms.extend(opened)
        self.count += len(opened)
        tick = {"ts": ts.isoformat(), "rows": [self._shown(r) for r in rows]}
        self.history.append(tick)
        return tick

    def _clock(self, alarm: dict) -> None:
        """경보가 울린 다음에야 정답표를 보고 몇 초 걸렸는지 잰다. 탐지기는 이 결과를 모른다."""
        if alarm.get("clocked") != alarm["since"]:
            alarm["after"] = None
            if found := hit(alarm, self._touched(), alarm["since"]):
                alarm["after"], alarm["clocked"], alarm["by"] = seconds(*found), alarm["since"], found[1].get("by")

    def _touched(self) -> list[dict]:
        return [*self.control.done, *self.control.active.values()]

    @staticmethod
    def _alarm(a: dict) -> dict:
        return {**{k: a.get(k) for k in ("no", "id", "kind", "value", "calm", "after", "by", "excused")}, "run": len(a["seen"]) - bisect_left(a["seen"], a["since"]),
                "start": a["start"].isoformat(), "end": a["end"] and a["end"].isoformat()}

    def _alarms(self) -> dict:
        """지금 울리는 경보 모두와, 최근 경보 12개."""
        return {"alarms": [self._alarm(a) for a in self.detector.open.values()], "log": [self._alarm(a) for a in list(self.alarms)[-12:]]}

    def status(self) -> dict:
        used = sum(self.factory.kwh[i] - k for i, k in self.day_start.items())
        told = {*self.detector.learned, *self.detector.works}       # 정상 작업이라고 알려 준 설비에서 안 울린 것은 놓친 것이 아니다
        trials = [t for t in grade(self._touched(), list(self.alarms)) if t["alarm"] or t["id"] not in told]
        secs = sorted(t["secs"] for t in trials if t["alarm"])
        return {"lines": self.lines, "kwh_today": round(used, 3), "alarms_today": self.count,
                "tries": len(trials), "caught": len(secs), "usually": secs[len(secs) // 2] if secs else None,
                "file": self.store.path(datetime.now(KST)).as_posix().removeprefix(f"{ROOT.as_posix()}/"), "error": self.error}

    def hello(self) -> dict:
        p = self.profile
        return {"equipment": [{"id": e["id"], "name": e["name"]} for e in p["equipment"]], "step": STEP, "hold": HOLD, "limits": LIMITS,
                "usual": {k: p[k] for k in ("voltage", "current", "power_factor", "kw")}, "safe": SAFE, **self._works(),
                "props": {e["id"]: props_of(e["id"]) for e in p["equipment"]}, "reports": list(self.reports.recent),
                "history": list(self.history), **self._alarms(), "controls": self.control.shown(), "factory": self.control.factory(), "status": self.status()}

    def touched(self) -> dict:
        """건드린 것이 바뀌었다. 보고 있는 모든 화면에 알린다."""
        shown = {"controls": self.control.shown(), "factory": self.control.factory()}
        self._send("control", shown)
        return shown

    def _works(self) -> dict:
        """작업 중인 설비와, 설비마다 배워서 넓힌 한계."""
        now, d = datetime.now(KST).replace(tzinfo=None), self.detector
        return {"works": [{"id": i, "left": max(0, round((w["until"] - now).total_seconds()))} for i, w in d.works.items()], "learned": d.learned}

    def work(self, eid: int, body: dict) -> dict:
        """정상 작업이라고 알리거나(on: true), 작업을 끝내거나(on: false), 배운 것을 지운다(forget: true)."""
        d, a = self.detector, self.control.active.get(eid)
        if body.get("forget") is True:
            if eid not in d.learned and eid not in d.works:     # 지울 것도 없는데 되풀이해 눌러 기록만 쌓지 못하게
                raise Refused("배운 것이 없습니다.")
            d.forget(eid)
        elif body.get("on") is True:
            if a and "halt" in a["props"]:
                raise Refused("공장 전체가 멈춰 있습니다. 공장부터 다시 켜세요.")
            if a and a["tripped"]:
                raise Refused("불이 난 설비입니다. 불부터 꺼야 합니다." if "fire" in a["props"] else "차단기가 떨어진 설비입니다. 까닭을 고치고 전원을 켜세요.")
            try:
                d.work(eid, datetime.now(KST).replace(tzinfo=None) + timedelta(seconds=WORK))
            except TooFar as e:
                kind = e.args[0]
                raise Refused("값이 굳어 있어 정상인지 알 수 없습니다. 통신선부터 보세요." if kind == "stuck" else
                              f"안전 한계({SAFE[kind]}{'V' if 'volt' in kind else 'A' if 'curr' in kind else '%'})를 넘은 값이라 정상으로 배울 수 없습니다. 먼저 조치하세요.") from None
        elif body.get("on") is False and eid in d.works:
            d.finish(eid)
        else:
            raise Refused("작업 중이 아닙니다.")
        self.study()
        return self._works()

    def study(self) -> None:
        """배운 것이 바뀌었으면 적어 두고 화면에 알린다. 리포트 담당은 적어 둔 파일을 읽어 같은 기준을 쓴다."""
        d = self.detector
        if not d.news:
            return
        self.works.keep(d, self.names)
        self._send("work", {**self._works(), **self._alarms(), "factory": self.control.factory(), "news": [{k: n[k] for k in ("id", "what", "limits")} for n in d.news]})
        d.news.clear()

    def claim(self, key: str) -> int:
        """작업자가 조치했다고 알렸다. 리포트 담당이 읽을 파일에 적는다. 확인할 때까지 남은 초를 돌려준다."""
        if key not in {f"{a['id']}|{a['kind']}|{a['start'].isoformat()}" for a in self.detector.open.values()}:
            raise Refused("이미 풀렸거나 없는 이상입니다.")       # 지난 이상까지 받으면 한 사람이 하루치 LLM을 금방 다 쓴다
        now = time.time()
        left = round(self.claimed.get(key, 0) + LOOK - now)
        if left <= 0:
            left, self.claimed[key] = LOOK, now
            with open(CLAIMS, "ab") as f:
                f.write((json.dumps({"key": key, "at": f"{datetime.now(KST):%Y-%m-%dT%H:%M:%S}"}, ensure_ascii=False) + "\n").encode("utf-8"))
            self._send("claim", {"key": key, "left": left})
        return left

    def _send(self, name: str, data: dict) -> None:
        text = self._event(name, data)
        self.sent += 1
        for q in self.screens:
            if q.full():
                q.get_nowait()
            q.put_nowait(text)

    async def run(self) -> None:
        """벽시계의 0초, 5초, 10초...에 맞춰 값을 만든다."""
        while True:
            due = (time.time() // STEP + 1) * STEP
            while (wait := due - time.time()) > 0:
                await asyncio.sleep(wait)
            ts = datetime.fromtimestamp(time.time() // STEP * STEP, KST).replace(tzinfo=None)
            rows = self.factory.tick(ts)
            try:
                self.store.append(ts, rows)
                self.error = ""
            except OSError as e:        # 디스크가 차도 화면은 살려 두고, 저장이 안 된다는 것을 화면에 알린다
                self.error = f"저장하지 못했습니다: {e.strerror}"
                print(self.error, file=sys.stderr, flush=True)
            tick = self._remember(ts, rows)
            self.study()
            for alarm in self.detector.open.values():
                self._clock(alarm)
            self._send("tick", {**tick, **self._alarms(), "over": [self._alarm(a) for a in self.over],
                                "controls": self.control.shown(), "factory": self.control.factory(), "status": self.status()})

    async def stir(self) -> None:
        """가끔 이상을 하나 일으킨다. 값이 나오는 때와 어긋나게 일으켜서, 잡는 데 걸린 시간이 사람이 건드렸을 때와 똑같이 재어진다."""
        while self.trouble:
            await asyncio.sleep(max(0.2, self.trouble.next - time.time()))
            if time.time() >= self.trouble.next and self.trouble.make():
                self.touched()

    async def tend(self) -> None:
        """1초마다: 버티던 차단기를 떨어뜨리고, 새 리포트를 화면에 보내고, 누가 보고 있는지 리포트 담당에게 알린다."""
        n = 0
        while True:
            await asyncio.sleep(1)
            if self.control.step():
                self.touched()
            for r in self.reports.fresh():
                self._send("report", r)
            n += 1
            if self.screens and n % 20 == 1:
                WATCHING.touch()

    def welcome(self) -> str:
        """처음 온 화면에 보낼 글. 170KB라서, 누가 쉬지 않고 들락거려도 1초에 한 번만 새로 만든다."""
        now = self.sent, int(time.time())
        if self.first[0] != now:
            self.first = now, self._event("hello", self.hello())
        return self.first[1]

    async def watch(self, who: str):
        if len(self.screens) >= MAX_SCREENS or list(self.screens.values()).count(who) >= MAX_EACH:      # 바로 끊으면 브라우저가 자리가 날 때까지 몇 초마다 다시 묻는다
            return
        q: asyncio.Queue = asyncio.Queue(maxsize=24)
        self.screens[q] = who
        WATCHING.touch()                            # 보는 사람이 생겼다. 리포트 담당이 이때부터 LLM을 부른다
        try:
            yield self.welcome()
            while True:
                yield await q.get()
        finally:
            self.screens.pop(q, None)

    @staticmethod
    def _event(name: str, data: dict) -> str:
        return f"event: {name}\ndata: {json.dumps(data, ensure_ascii=False, separators=(',', ':'))}\n\n"


class Gate:
    """누구나 누를 수 있는 단추라서 너무 잦은 요청을 막는다. 물통에 차오르는 만큼만 쓸 수 있다.
    교실 하나가 같은 주소로 들어올 수 있어 한 주소에 1초 3번, 한두 사람이 모두를 막지 못하게 합쳐서는 1초 20번으로 둔다."""

    def __init__(self):
        self.left: dict[str, tuple[float, float]] = {}

    def ok(self, who: str) -> bool:
        now = time.monotonic()
        if len(self.left) > 2000:
            self.left = {k: v for k, v in self.left.items() if k == "모두"}
        for key, size, per in ((who, 30, 3), ("모두", 200, 20)):
            left, at = self.left.get(key, (size, now))
            left = min(size, left + (now - at) * per)
            if left < 1:
                return False
            self.left[key] = left - 1, now
        return True


class Static(StaticFiles):
    """고친 화면이 새로고침 한 번에 보이게 한다."""

    def file_response(self, *args, **kwargs):
        r = super().file_response(*args, **kwargs)
        r.headers["Cache-Control"] = "no-cache"
        return r


def build(twin: Twin) -> FastAPI:
    @asynccontextmanager
    async def lifespan(_app):
        def ended(t: asyncio.Task) -> None:
            if not t.cancelled() and t.exception():     # 데이터가 멈춘 채 화면만 살아 있지 않게 함께 끈다
                sys.excepthook(type(t.exception()), t.exception(), t.exception().__traceback__)
                os._exit(1)
        tasks = [asyncio.create_task(job()) for job in (twin.run, twin.stir, twin.tend)]
        for t in tasks:
            t.add_done_callback(ended)
        yield
        for t in tasks:
            t.cancel()

    app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
    app.add_middleware(GZipMiddleware, minimum_size=1000, compresslevel=4)      # 더 세게 줄이면 그동안 값 만들기가 밀린다

    def sender(request: Request) -> str:
        return request.client.host if request.client else "?"

    @app.get("/stream")
    async def stream(request: Request):
        # no-transform: 실습 서버의 code-server가 압축하느라 값을 모아 두면 화면이 멈춘다
        return StreamingResponse(twin.watch(sender(request)), media_type="text/event-stream", headers={"Cache-Control": "no-store, no-transform"})

    gate = Gate()
    ids = {e["id"] for e in twin.profile["equipment"]}

    async def read(request: Request) -> dict:
        """화면에서 온 요청을 읽는다. 누구나 보낼 수 있으니 잦기, 크기, 모양을 먼저 본다."""
        if not gate.ok(sender(request)):
            raise Refused("너무 자주 눌렀습니다. 조금 뒤에 다시 누르세요.", 429)
        size = request.headers.get("content-length", "")
        try:
            if not size.isdigit() or int(size) > 500 or not request.headers.get("content-type", "").startswith("application/json"):     # 다른 사이트가 몰래 보낸 것도 여기서 걸린다
                raise ValueError
            body = json.loads(await asyncio.wait_for(request.body(), 5))      # 글을 안 보내고 자리만 붙잡고 있으면 끊는다
            if not isinstance(body, dict):
                raise ValueError
        except (ValueError, TimeoutError):
            raise Refused("받을 수 없는 모양입니다.") from None
        return body

    def machine(body: dict) -> int:
        """몇 번 설비인가. 파이썬에서는 1.0도 True도 1과 같다. 그대로 받아 파일에 1.0이라고 적으면 다음에 켤 때 못 읽으니, 정말 정수인지 본다."""
        eid = body.get("id")
        if type(eid) is not int or eid not in ids:
            raise Refused("그런 설비가 없습니다.")
        return eid

    @app.exception_handler(Refused)
    async def refused(_request: Request, e: Refused):
        return JSONResponse({"error": e.args[0]}, e.args[1] if len(e.args) > 1 else 400)

    @app.post("/control")
    async def control(request: Request):
        """설비를 건드린다.
        값 바꾸기 {"id": 1, "voltage": 30} / 물건 {"id": 1, "prop": "log", "on": true} / 원래대로 {"id": 1, "reset": true} / 모두 {"all": true}
        스프링클러가 터져 멈춘 공장을 다시 켜기 {"restart": true}"""
        body, c = await read(request), twin.control
        if body.get("all") is True:
            for eid in list(c.active):
                c.reset(eid)
            return twin.touched()
        if body.get("restart") is True:
            c.restart()
            return twin.touched()
        eid = machine(body)
        if body.get("reset") is True or len(body) == 1:
            c.reset(eid)
        elif "prop" in body:
            if not isinstance(body["prop"], str) or not isinstance(body.get("on"), bool):
                raise Refused("받을 수 없는 모양입니다.")
            c.prop(eid, body["prop"], body["on"])
        else:
            c.set(eid, check(body))
        return twin.touched()

    @app.post("/work")
    async def work(request: Request):
        """정상 작업이라고 알린다. {"id": 1, "on": true} 시작 / {"id": 1, "on": false} 끝 / {"id": 1, "forget": true} 처음 기준으로"""
        body = await read(request)
        return twin.work(machine(body), body)

    @app.post("/claim")
    async def claim(request: Request):
        """조치했다고 알린다. {"key": "1|current_high|2026-12-31T11:20:45"} 30초 뒤 리포트 담당이 값을 보고 확인한다."""
        key = (await read(request)).get("key")
        if not isinstance(key, str):
            raise Refused("받을 수 없는 모양입니다.")
        return {"left": twin.claim(key)}

    app.mount("/", Static(directory=HERE / "static", html=True))
    return app


def only_one():
    """두 번 켜면 같은 파일에 두 배로 쌓인다. 먼저 켠 것이 있으면 멈춘다."""
    OUT.mkdir(parents=True, exist_ok=True)
    f = open(OUT.parent / ".power.lock", "w")
    try:
        fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        sys.exit("디지털트윈이 이미 켜져 있습니다. 먼저 켠 터미널에서 Ctrl + C 로 끕니다.")
    return f


if __name__ == "__main__":
    lock = only_one()
    twin = Twin(profile())
    print(f"디지털트윈: http://127.0.0.1:{PORT}  (쌓는 곳: {OUT})", flush=True)
    uvicorn.run(build(twin), host=HOST, port=PORT, log_level="warning", timeout_graceful_shutdown=2)
