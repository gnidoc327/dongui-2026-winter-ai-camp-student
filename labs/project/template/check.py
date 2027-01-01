"""우리 팀 저장소 점검

    uv run check.py            고친 뒤마다: 문법, 화면이 열리는지, 비밀 값과 데이터가 섞이지 않았는지
    uv run check.py --final    내기 전에: README, 화면 캡처, 기획서, 발표자료까지
    uv run check.py --quick    문법과 비밀 값만 (Kiro 훅이 파일을 고칠 때마다 돌린다)

커밋할 때는 .githooks/pre-commit 이 --commit 으로 저절로 돌린다. 막히면 까닭이 나온다.
"""
import json
import os
import re
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TEACHER = "gnidoc327"
MB = 1024 * 1024

# 올리면 안 되는 파일: 키가 든 설정, 데이터
BAD_NAME = re.compile(r"(^|/)\.env(?!\.example$)[^/]*$|(^|/)data/|(power|tofu|diecasting)_daton|\.(parquet|bmp|zip|7z|tar|gz|pem|key)$", re.I)
# 글 안에서 찾는 것: 모양으로 알아보는 비밀 값
SECRET = re.compile(r"AIza[\w-]{20,}|\bAQ\.[\w-]{20,}|\bup_\w{16,}|\bsk-[\w-]{16,}|\bgh[pousr]_\w{20,}|github_pat_\w{20,}"
                    r"|\b(?:AKIA|ASIA)[0-9A-Z]{16}\b|\bxox[abprs]-[\w-]{8,}|postgres(?:ql)?://[^\s\"'`]+@(?!localhost|127\.0\.0\.1|db\b)[\w-]+\.[\w.-]+")
bad = 0


def ok(text: str) -> None:
    print(f"[OK]   {text}")


def no(text: str, todo: str) -> None:
    global bad
    bad += 1
    print(f"[실패] {text}\n       할 일: {todo}")


def git(*args: str, text: bool = True):
    return subprocess.run(["git", "-c", "core.quotepath=off", *args], cwd=ROOT, capture_output=True, text=text)


def leaks(commit: bool) -> None:
    """비밀 값과 데이터가 섞였는지. commit 이면 지금 커밋하려는 것만 본다."""
    args = ("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z") if commit else ("ls-files", "-co", "--exclude-standard", "-z")
    n = bad
    for name in filter(None, git(*args).stdout.split("\0")):
        path = ROOT / name
        if BAD_NAME.search(name):
            no(f"올리면 안 되는 파일: {name}", f"git rm --cached '{name}' 로 빼고, .gitignore 에 적습니다. 파일은 그대로 남습니다")
            continue
        raw = git("show", f":{name}", text=False).stdout if commit else (path.read_bytes() if path.is_file() else b"")
        limit = 5 if name.lower().endswith((".csv", ".json", ".jsonl")) else 50
        if len(raw) > limit * MB:
            no(f"너무 큰 파일({len(raw) // MB}MB): {name}", "데이터라면 빼고, 영상이라면 짧게 다시 찍습니다. GitHub는 100MB가 넘는 파일을 받지 않습니다")
        elif b"\0" not in raw[:8000] and SECRET.search(raw.decode("utf-8", "ignore")):
            no(f"API 키나 비밀번호로 보이는 글자가 있습니다: {name}", "그 값을 .env 로 옮깁니다. 이미 GitHub에 올렸다면 그 키를 지우고 새로 만듭니다")
    if bad == n and not commit:
        ok("비밀 값과 데이터가 섞이지 않음")


def syntax() -> None:
    n = bad
    for path in sorted([*ROOT.glob("*.py"), *(p for d in ("app", "common", "tools") for p in (ROOT / d).rglob("*.py"))]):
        try:
            compile(path.read_text(encoding="utf-8"), str(path), "exec")
        except SyntaxError as e:
            no(f"문법 오류: {path.relative_to(ROOT)} {e.lineno}번째 줄 ({e.msg})", "이 줄을 AI에게 보여 주고 고쳐 달라고 합니다")
    scripts = [p for p in sorted((ROOT / "app").rglob("*.js")) if not {"vendor", "node_modules"} & set(p.parts)]      # 직접 만든 웹 화면
    for path in scripts if shutil.which("node") else ():
        r = subprocess.run(["node", "--input-type=module", "--check"], input=path.read_bytes(), capture_output=True)
        if r.returncode:
            said = r.stderr.decode("utf-8", "replace")
            line, why = re.search(r"\[stdin\]:(\d+)", said), re.search(r"^\w*Error: (.+)$", said, re.M)
            no(f"문법 오류: {path.relative_to(ROOT)} {line[1] if line else '?'}번째 줄 ({why[1] if why else said[-200:]})", "이 줄을 AI에게 보여 주고 고쳐 달라고 합니다")
    if bad == n:
        ok("코드 문법")


def screen() -> None:
    """앱을 다른 번호로 잠깐 켜서 화면이 열리는지 본다. 켜 둔 앱과 부딪치지 않는다."""
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    log = tempfile.TemporaryFile("w+", encoding="utf-8", errors="replace")
    box = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)     # 디지털트윈이 점검하는 동안 쌓는 값. 켜 둔 앱의 것과 섞이지 않게 따로 둔다
    env = {**os.environ, "PORT": str(port), "BROWSER": "true", "PYTHONUNBUFFERED": "1", "TWIN_OUT": f"{box.name}/power"}   # BROWSER=true: 점검할 때는 브라우저를 열지 않는다
    app = subprocess.Popen(["bash", "run.sh"], cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
    opened, t0 = False, time.time()
    try:
        while time.time() - t0 < 90 and app.poll() is None and not opened:
            try:
                opened = urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=3).status == 200
            except urllib.error.HTTPError as e:
                if e.code >= 500:
                    break
            except OSError:
                time.sleep(0.5)
    finally:
        try:
            os.killpg(app.pid, signal.SIGTERM)
            app.wait(10)
        except (ProcessLookupError, subprocess.TimeoutExpired):
            pass
        box.cleanup()
    if opened and "streamlit" in (ROOT / "run.sh").read_text(encoding="utf-8"):
        # Streamlit 은 코드가 틀려도 화면은 열린다. 그래서 한 번 돌려 보고 오류가 있는지 본다
        code = ("import sys; from streamlit.testing.v1 import AppTest; t = AppTest.from_file('app/app.py', default_timeout=80).run(); "
                "[print(e.message) for e in t.exception]; sys.exit(bool(t.exception))")
        r = subprocess.run([sys.executable, "-c", code], cwd=ROOT, capture_output=True, text=True)
        if r.returncode:
            return no("화면에 오류가 나옵니다: " + (r.stdout.strip() or r.stderr.strip())[-300:], "이 글을 AI에게 보여 주고 고쳐 달라고 합니다")
    if opened:
        return ok(f"화면이 열림 ({time.time() - t0:.0f}초)")
    log.seek(0)
    tail = "\n".join("       | " + line[:200] for line in log.read().strip().splitlines()[-12:])
    no(f"화면이 열리지 않음\n{tail}", "위의 글을 AI에게 보여 주고 고쳐 달라고 합니다. 직접 보려면 bash run.sh 를 켭니다")


def final() -> None:
    """내기 전에 갖출 것."""
    for name in ("README.md", "AGENTS.md", "docs/plan.md", "docs/slides.md"):
        path = ROOT / name
        left = path.read_text(encoding="utf-8").count("(채우기") if path.is_file() else -1
        if left:
            no(f"{name}에 " + (f"안 채운 칸 {left}개" if left > 0 else "파일이 없음"), "채우거나, 필요 없는 줄은 지웁니다")
        else:
            ok(f"{name} 다 채움")
    readme = (ROOT / "README.md").read_text(encoding="utf-8") if (ROOT / "README.md").is_file() else ""
    gone = [m for m in re.findall(r"!\[[^\]]*\]\(([^)\s]+)\)", readme) if not m.startswith("http") and not (ROOT / m).is_file()]
    if gone:
        no(f"README의 그림이 없음: {', '.join(gone)}", "uv run tools/shot.py 로 화면을 찍어 그 이름으로 저장합니다")
    shots = [p for p in (ROOT / "screenshots").glob("*") if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".gif", ".mp4", ".webm")]
    ok(f"실행 화면 {len(shots)}개") if len(shots) >= 3 else no(f"실행 화면이 {len(shots)}개", "주 기능이 보이는 화면을 세 장 이상 screenshots/ 에 넣습니다")
    decks = [p for p in (ROOT / "docs").glob("*") if p.suffix.lower() in (".pptx", ".pdf")]
    if not decks:
        no("발표자료가 없음", "docs/slides.md 를 쓰고 uv run tools/make_pptx.py 를 칩니다")
    elif shots and max(p.stat().st_mtime for p in shots) > max(p.stat().st_mtime for p in decks) + 1:
        no("발표자료보다 새로 찍은 화면이 있음", "발표자료의 화면과 숫자를 지금 앱과 맞추고 uv run tools/make_pptx.py 를 다시 칩니다")
    else:
        ok("발표자료: " + ", ".join(p.name for p in decks))
    log = (ROOT / "CHANGELOG.md").read_text(encoding="utf-8") if (ROOT / "CHANGELOG.md").is_file() else ""
    n = len(re.findall(r"^## (?!본보기)", log, flags=re.M))
    ok(f"바뀐 기록 {n}개") if n >= 3 else no(f"바뀐 기록이 {n}개", "CHANGELOG.md 에 AI에게 지시한 것과 처리한 것을 적습니다")
    if git("status", "--porcelain").stdout.strip():
        no("아직 커밋하지 않은 것이 있음", "AI 도구에서 /team-save 를 칩니다")
    elif git("log", "--oneline", "@{u}..").stdout.strip():
        no("아직 GitHub에 올리지 않은 커밋이 있음", "git push 를 칩니다")
    else:
        ok("모두 GitHub에 올림")
    r = subprocess.run(["gh", "repo", "view", "--json", "nameWithOwner,isPrivate"], cwd=ROOT, capture_output=True, text=True)
    if r.returncode:
        return print("[건너뜀] GitHub에서 확인하지 못함 (gh auth login 을 했는지 봅니다)")
    repo = json.loads(r.stdout)
    ok("비공개 저장소") if repo["isPrivate"] else no("저장소가 공개로 되어 있음", "GitHub 저장소의 Settings 맨 아래에서 비공개(Private)로 바꿉니다")
    seen = "".join(subprocess.run(["gh", "api", f"repos/{repo['nameWithOwner']}/{what}", "--jq", key], cwd=ROOT, capture_output=True, text=True).stdout
                   for what, key in (("collaborators", ".[].login"), ("invitations", ".[].invitee.login"))).split()
    ok("강사를 초대함") if TEACHER in seen else print(f"[확인] 강사({TEACHER})를 초대했는지 저장소를 만든 사람이 봅니다 (Settings, Collaborators)")


def main() -> int:
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    if mode == "--commit":
        leaks(commit=True)
        if bad:
            print("\n커밋을 멈췄습니다. 위의 할 일을 한 뒤 다시 커밋합니다.")
        return bool(bad)
    syntax()
    leaks(commit=False)
    if mode != "--quick":
        screen()
    if mode == "--final":
        final()
    print("\n모두 통과했습니다." if not bad else f"\n고칠 것이 {bad}개 있습니다. 맨 위 것부터 고칩니다.")
    return bool(bad)


if __name__ == "__main__":
    sys.exit(main())
