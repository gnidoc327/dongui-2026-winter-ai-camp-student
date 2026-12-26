"""웹 검색 도구. 실습 프로젝트의 에이전트와 MCP 서버(examples/09_web_search)가 같은 함수를 쓴다.

내 컴퓨터의 Aside 브라우저(https://aside.com/download)가 뒤에서 구글을 검색하고 페이지를 읽는다. 가입할 검색 서비스도 API 키도 없다.
구글 검색 화면만 평소 프로필로 열고, 찾은 페이지는 로그인이 없는 따로 떼어 둔 프로필에서 읽는다.
그래서 AI가 메일이나 대시보드처럼 내 계정으로만 보이는 화면을 읽지 못한다.

    uv run python -m common.web "산업용 전기요금 2026 개편"
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys

_found: set[str] = set()   # 검색에 나온 주소. read_page는 여기 있는 것만 연다

_OPEN = "const p = await openTab(%s, { waitUntil: 'domcontentloaded' });\nawait sleep(900);\n"
_OPEN_APART = """
await subProfiles.create('web-search');
const p = await openTab(%s, { subProfile: 'web-search', waitUntil: 'domcontentloaded' });
await sleep(900);
"""

_SEARCH = """
const r = await p.evaluate(() => {
  if (location.pathname.startsWith('/sorry')) return 'BLOCKED';
  const out = [];
  let hidden = 0;
  for (const h of document.querySelectorAll('a h3')) {
    const a = h.closest('a');
    if (/google\\.com\\/goto/.test(a.href)) hidden++;   // 구글에 로그인하지 않으면 진짜 주소를 주지 않는다
    if (!/^https?:/.test(a.href) || new URL(a.href).hostname.endsWith('google.com')) continue;
    let b = a;
    for (let k = 0; k < 6 && b.parentElement && b.parentElement.querySelectorAll('a h3').length === 1; k++) b = b.parentElement;
    out.push({ title: h.innerText, url: a.href, text: b.innerText.replace(h.innerText, '').replace(/\\s+/g, ' ').trim().slice(0, 400) });
  }
  return out.length || !hidden ? out : 'LOGIN';
});
"""

_READ = """
const r = await p.evaluate(() => (document.querySelector('article, main') || document.body).innerText.replace(/\\n{3,}/g, '\\n\\n').slice(0, 6000));
"""


def _aside(url: str, script: str, start: str = _OPEN):
    exe = shutil.which("aside")
    if not exe:
        raise RuntimeError("aside 명령이 없습니다. https://aside.com/download 에서 Aside를 설치하고 examples/09_web_search/README.md의 준비를 하세요")
    code = start % json.dumps(url) + script + "await closeTab(p);\nconsole.log('RESULT' + JSON.stringify(r));"
    try:
        out = subprocess.run([exe, "repl", "--title", "웹 검색", "--", code], capture_output=True, text=True, timeout=60)
    except subprocess.TimeoutExpired:
        raise RuntimeError("60초 안에 페이지가 열리지 않았습니다. 다른 주소나 검색어로 다시 하세요") from None
    for line in out.stdout.splitlines():
        if line.startswith("RESULT"):
            return json.loads(line[6:])
    text = out.stdout + out.stderr
    if "not connected" in text or "no normal browser window" in text or "running" in text:
        raise RuntimeError("Aside 브라우저에 연결하지 못했습니다. Aside를 켜고 창을 하나 열어 둔 뒤 다시 하세요")
    raise RuntimeError("Aside가 페이지를 열지 못했습니다: " + (text.strip().splitlines() or ["(내용 없음)"])[-1][:200])


def web_search(query: str, n: int = 5) -> list:
    """인터넷에서 찾는다. query는 검색어, n은 결과 수(최대 10). 제목, 주소, 짧은 글을 돌려준다. 요즘 소식이나 우리 데이터에 없는 사실을 확인할 때 쓴다."""
    import time
    from urllib.parse import quote

    # 끝의 숫자: 주소를 매번 다르게 한다. 같으면 브라우저가 로그인 전에 저장해 둔 화면을 다시 보여 줄 때가 있다
    r = _aside(f"https://www.google.com/search?hl=ko&q={quote(query)}&_={time.time_ns()}", _SEARCH)
    if r == "BLOCKED":
        raise RuntimeError("구글이 사람인지 확인하려고 합니다. 너무 자주 검색했으니 몇 분 쉬었다가 다시 하세요")
    if r == "LOGIN":
        raise RuntimeError("Aside에서 구글(google.com)에 한 번 로그인한 뒤 다시 하세요. 로그인하지 않으면 구글이 결과의 진짜 주소를 주지 않습니다")
    r = r[:max(1, min(int(n), 10))]
    _found.update(x["url"] for x in r)
    return r


def read_page(url: str) -> dict:
    """웹 페이지 하나의 본문을 읽는다. url은 web_search가 돌려준 주소만 된다. 검색 결과의 짧은 글로 모자랄 때 쓴다."""
    if url not in _found:
        raise ValueError("web_search 결과에 나온 주소만 읽을 수 있습니다. 먼저 검색하세요")
    return {"url": url, "text": _aside(url, _READ, _OPEN_APART)}


if __name__ == "__main__":
    for x in web_search(" ".join(sys.argv[1:]) or "제조업 예지보전 사례"):
        print(f"- {x['title']}\n  {x['url']}\n  {x['text'][:120]}\n")
