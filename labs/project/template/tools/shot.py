# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright==1.66.1"]   # 브라우저와 짝이 맞아야 해서 버전을 고정한다
# ///
"""켜 둔 앱의 화면을 찍는다. 창은 뜨지 않는다.

    uv run tools/shot.py http://127.0.0.1:7860 screenshots/01-main.png
    uv run tools/shot.py http://127.0.0.1:7860 screenshots/02-result.png --click 보기 --wait 8
    uv run tools/shot.py http://127.0.0.1:7860 screenshots/03-all.png --full

화면의 코드에서 오류가 났으면 [화면 오류]로 함께 알려 준다.
처음 한 번은 화면 없는 브라우저(크로미엄)를 받느라 1~2분 걸린다.
"""
import argparse
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import Error, sync_playwright

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("url", help="찍을 주소")
ap.add_argument("out", help="저장할 파일(.png 또는 .jpg)")
ap.add_argument("--click", action="append", default=[], help="찍기 전에 누를 단추나 탭의 글자. 여러 번 쓸 수 있다")
ap.add_argument("--wait", type=float, default=4, help="열거나 누른 뒤 기다릴 초")
ap.add_argument("--full", action="store_true", help="보이는 곳만이 아니라 화면 전체")
ap.add_argument("--size", default="1280x800", help="창 크기")
a = ap.parse_args()
width, height = map(int, a.size.split("x"))
wrong: list[str] = []


def shoot() -> None:
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--enable-unsafe-swiftshader"])      # 그래픽카드가 없는 서버에서도 3D 화면이 찍히게
        page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=2, locale="ko-KR")
        page.on("pageerror", lambda e: wrong.append(str(e).splitlines()[0]))
        page.goto(a.url, wait_until="load", timeout=60_000)
        page.wait_for_timeout(a.wait * 1000)
        for text in a.click:
            target = page.get_by_role("button", name=text).or_(page.get_by_role("tab", name=text)).or_(page.get_by_text(text, exact=True))
            target.first.wait_for(timeout=10_000)       # 글자가 틀렸으면 여기서 바로 멈춘다
            target.first.click(timeout=60_000)          # 3D 화면은 그래픽카드 없는 서버에서 누르는 데만 20초쯤 걸린다
            page.wait_for_timeout(a.wait * 1000)
        Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=a.out, full_page=a.full)
        browser.close()


try:
    shoot()
except Error as e:
    if "Executable doesn't exist" not in str(e) and "missing dependencies" not in str(e) and "shared libraries" not in str(e):
        sys.exit(f"[실패] {str(e).splitlines()[0]}\n앱이 켜져 있는지(bash run.sh), 단추의 글자가 맞는지 봅니다.")
    print("화면을 찍을 브라우저를 받습니다. 처음 한 번만 1~2분 걸립니다.", flush=True)
    r = subprocess.run([sys.executable, "-m", "playwright", "install", "--with-deps", "--only-shell", "chromium"], capture_output=True, text=True)
    if r.returncode:
        sys.exit("[실패] 브라우저를 받지 못했습니다. 인터넷과 디스크(df -h /)를 봅니다.\n" + (r.stderr or r.stdout)[-500:])
    shoot()
for text in dict.fromkeys(wrong):
    print(f"[화면 오류] {text}")
print(f"저장했습니다: {a.out} ({Path(a.out).stat().st_size // 1024}KB)")
