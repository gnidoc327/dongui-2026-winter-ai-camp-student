# /// script
# requires-python = ">=3.11"
# dependencies = ["python-pptx", "pillow"]
# ///
"""docs/slides.md 를 파워포인트 파일로 만든다. 받아서 파워포인트나 구글 슬라이드에서 마저 고칠 수 있다.

    uv run tools/make_pptx.py            docs/slides.md 를 읽어 docs/slides.pptx 로

쓰는 법: '# 제목'은 표지, '## 제목'은 새 장, '- 글'은 말 한 줄, '![설명](그림)'은 그림, '> 글'은 발표할 때 할 말(노트)
"""
import re
import sys
from pathlib import Path

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR
from pptx.oxml.ns import qn
from pptx.util import Emu, Inches, Pt

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "docs/slides.md")
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else SRC.with_suffix(".pptx")
FONT, INK, BLUE, GRAY = "맑은 고딕", RGBColor(0x1B, 0x26, 0x3B), RGBColor(0x1F, 0x5F, 0xBF), RGBColor(0x5B, 0x67, 0x78)
MAX_LINES, MAX_CHARS = 5, 45


def read(text: str) -> list[dict]:
    slides: list[dict] = []
    for line in text.splitlines():
        line = line.strip()
        if m := re.match(r"(#{1,2}) (.+)", line):
            slides.append({"cover": len(m[1]) == 1, "title": m[2], "lines": [], "image": None, "notes": []})
        elif not slides or not line:
            continue
        elif m := re.match(r"!\[[^\]]*\]\(([^)]+)\)", line):
            slides[-1]["image"] = SRC.parent / m[1]
        elif line.startswith(">"):
            slides[-1]["notes"].append(line[1:].strip())
        else:
            slides[-1]["lines"].append(line[2:] if line.startswith(("- ", "* ")) else line)
    return slides


def write(frame, lines: list[str], size: int, color=INK, bold=False, gap=0, dot=False) -> None:
    frame.word_wrap = True
    for i, line in enumerate(lines):
        p = frame.paragraphs[0] if i == 0 else frame.add_paragraph()
        p.space_after = Pt(gap)
        if dot:   # 글머리표. 줄이 바뀌어도 글자끼리 줄이 맞게 들여 쓴다
            pr = p._p.get_or_add_pPr()
            pr.set("marL", str(Pt(size)))
            pr.set("indent", str(-Pt(size)))
            pr.append(pr.makeelement(qn("a:buChar"), {"char": "•"}))
        for j, part in enumerate(re.split(r"\*\*(.+?)\*\*", line.replace("`", ""))):   # **굵게**
            if part:
                r = p.add_run()
                r.text, r.font.size, r.font.bold, r.font.name, r.font.color.rgb = part, Pt(size), bold or j % 2 == 1, FONT, color
                ea = r._r.get_or_add_rPr().makeelement(qn("a:ea"), {"typeface": FONT})   # 한글 글꼴은 따로 적어야 한다
                r._r.get_or_add_rPr().append(ea)


def box(slide, x, y, w, h, anchor=MSO_ANCHOR.TOP):
    frame = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h)).text_frame
    frame.vertical_anchor = anchor
    return frame


def bar(slide, x, y, w, h) -> None:
    s = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    s.fill.solid()
    s.fill.fore_color.rgb = BLUE
    s.line.fill.background()


def picture(slide, path: Path, x, y, w, h) -> None:
    iw, ih = Image.open(path).size
    k = min(Inches(w) / iw, Inches(h) / ih)
    pw, ph = Emu(int(iw * k)), Emu(int(ih * k))
    pic = slide.shapes.add_picture(str(path), Inches(x) + (Inches(w) - pw) // 2, Inches(y) + (Inches(h) - ph) // 2, pw, ph)
    pic.line.color.rgb, pic.line.width = RGBColor(0xC9, 0xD1, 0xDC), Pt(0.75)


slides, warn = read(SRC.read_text(encoding="utf-8")), []
deck = Presentation()
deck.slide_width, deck.slide_height = Inches(13.333), Inches(7.5)
for no, s in enumerate(slides, 1):
    page = deck.slides.add_slide(deck.slide_layouts[6])
    if s["cover"]:
        bar(page, 0.9, 2.55, 0.12, 1.5)
        write(box(page, 1.25, 2.4, 11, 1.2, MSO_ANCHOR.MIDDLE), [s["title"]], 44, bold=True)
        write(box(page, 1.25, 3.65, 11, 1.8), s["lines"], 22, GRAY, gap=6)
    else:
        bar(page, 0.7, 0.62, 0.1, 0.62)
        write(box(page, 0.95, 0.5, 11.6, 0.9, MSO_ANCHOR.MIDDLE), [s["title"]], 32, bold=True)
        image = s["image"] if s["image"] and s["image"].is_file() else None
        if s["image"] and not image:
            warn.append(f"{no}장: 그림이 없습니다 ({s['image']}). uv run tools/shot.py 로 찍습니다")
        wide = bool(image) and not s["lines"]
        if s["lines"]:
            write(box(page, 0.9, 1.75, 4.6 if image else 11.5, 5), s["lines"], 20 if image else 24, gap=14, dot=True)
        if image:
            picture(page, image, 0.9 if wide else 5.75, 1.65, 11.5 if wide else 6.9, 5.2)
        write(box(page, 12.2, 6.95, 0.8, 0.4), [str(no)], 12, GRAY)
    if s["notes"]:
        page.notes_slide.notes_text_frame.text = "\n".join(s["notes"])
    if len(s["lines"]) > MAX_LINES:
        warn.append(f"{no}장: 글이 {len(s['lines'])}줄입니다. {MAX_LINES}줄 아래로 줄이거나 장을 나눕니다")
    warn += [f"{no}장: 한 줄이 {len(x)}자입니다. 짧게 끊습니다: {x[:20]}..." for x in s["lines"] if len(x) > MAX_CHARS]
    if "(채우기" in s["title"] + "".join(s["lines"] + s["notes"]):
        warn.append(f"{no}장: 안 채운 칸이 있습니다")
deck.save(OUT)
print(f"{OUT} 를 만들었습니다. {len(slides)}장입니다. 왼쪽 목록에서 오른쪽 클릭하고 다운로드하면 파워포인트에서 열립니다.")
for w in warn:
    print("[주의]", w)
