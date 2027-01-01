"""LLM에게 묻고 답을 검사하는 곳. 언제 무엇을 물을지는 report.py가, 보여 줄 숫자는 facts.py가 정한다.

- 근거로 대응 요령(playbook.md)을 함께 준다. LLM은 까닭을 좁히고 할 일을 고른다.
- 답은 정해진 모양의 JSON으로 받는다. 준 적 없는 숫자가 있거나, 위험한 일을 시키거나, 코드가 잰 것과 어긋나게 판정하면
  까닭을 알려 주고 한 번 다시 시킨다. 그래도 안 되면 report.py가 대응 요령을 그대로 옮긴다.
"""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

from place import ROOT

MODEL = os.environ.get("TWIN_MODEL", "gemini")      # common/llm.py의 이름. 예: gemini:gemini-3.6-flash, ollama:gemma3:4b
PATIENCE = 20 if MODEL.startswith("gemini") else 180        # 초. 이만큼 기다려도 답이 없으면 대응 요령을 옮긴다. 내 컴퓨터에서 도는 모델은 느리다
LEVELS = ("지금 바로", "오늘 안에", "지켜보기")
BACK, NOT_YET = "돌아옴", "아직"
CHAIN = " -> "              # 대응 요령에서 이어진 이상을 적는 표시. 예: current_high -> stopped
MANY, MILD = "여러 대", "안전 한계 안"

SYSTEM = ("당신은 공장의 전기 설비를 오래 돌본 정비 반장입니다. 현장 작업자에게 지금 무엇이 문제이고 무엇부터 해야 하는지 알려 줍니다. "
          "쉬운 한국어로 짧게, '~습니다'로 끝맺습니다. 확실하지 않은 것은 '~일 수 있습니다'라고 씁니다.")
RULES = """[쓰는 법] 여기 적힌 말은 답에 옮기지 않습니다.
- 숫자는 위에 적힌 것만 그대로 씁니다. 새로 계산하거나 지어내지 않습니다. 앞으로 몇 분 뒤에 어떻게 된다는 말도 하지 않습니다.
- 전기함을 열거나 전선, 단자, 콘덴서, 차단기를 만질 일은 작업자에게 시키지 않고, 전기 안전관리자에게 맡기는 일로 씁니다. 그런 일이 없으면 쓰지 않습니다.
- 연기와 불은 값으로 알 수 없습니다. 봤다고 하지 않고 '~일 수 있습니다'라고 씁니다.
- 어려운 말은 풀어 씁니다. V, A, %, ~는 그대로 쓰고, 화살표나 굵은 글씨 표시는 쓰지 않습니다."""
NO_CLOCK = "- 시각은 쓰지 않습니다. 얼마 동안 이어졌는지만 씁니다."
SHAPE = "아래 모양의 JSON으로만 답합니다."

ASK = {
    "incident": """[본 것]
{facts}

[대응 요령]
{tips}

[이 설비]
{machine}

{rules}
{no_clock}
- [본 것]으로 까닭을 좁힙니다. [이 설비]에 적힌 까닭과 할 일이 맞으면 그것을 맨 앞에 씁니다. 대응 요령에서 이 설비에 맞지 않는 것은 뺍니다.
- 앞에 다른 이상이 이어졌으면 둘을 이어서 풀이합니다. '또 남', '다시 남'이라고 적혀 있으면 앞의 조치로 까닭이 없어지지 않았다고 알립니다.
- '정상 작업 중이라고 알려 둔 설비'라고 적혀 있으면, 정상 작업이라고 했지만 안전 한계를 넘었다고 알립니다.
- causes에는 까닭만 씁니다. 앞으로 생길 일은 risk에만 씁니다.
- 할 일은 급한 것부터 씁니다. 대응 요령에 '먼저'라고 적힌 것이 있으면 그것이 첫째입니다.
- '안전 한계 안에 있음'이라고 적혀 있으면 일감이 늘어난 정상 작업일 가능성을 problem과 causes의 맨 앞에 쓰고, 맞으면 화면의 '정상 작업이에요'를 누르라고 씁니다. 안전 한계를 넘었으면 이 말은 쓰지 않습니다.

{shape}
{{"title": "설비 이름과 문제를 24자 안으로",
 "problem": "두 문장. 첫 문장은 무엇이 얼마나 벗어났는지, 둘째 문장은 가장 의심되는 까닭. 110자 안",
 "causes": ["의심되는 까닭 하나와 그렇게 보는 이유. 70자 안. 가장 그럴듯한 것부터 두 개나 세 개"],
 "actions": ["지금 할 일을 순서대로. 하나에 55자 안. 세 개나 네 개"],
 "risk": "그냥 두면 무엇으로 번지는지 한 문장. 멈추는지, 불이 날 수 있는지",
 "level": "{levels} 가운데 하나"}}""",

    "check": """{who}에 이상이 났습니다. 정말 돌아왔는지 값을 보고 확인합니다.

[이상 때]
{was}

[앞서 알려 준 할 일]
{told}

[돌아온 뒤에 할 일]
{later}

[조치]
{claim}

[그 뒤의 값]
{now}

{rules}
{no_clock}
- 조치했다는 말을 믿지 말고 [그 뒤의 값]으로만 판정합니다. '지금 이상한 것'이 모두 '없음'이면 "{back}", 하나라도 남아 있으면 "{not_yet}"입니다.
- "{back}"이면 급한 일은 끝났습니다. 할 일은 [돌아온 뒤에 할 일]에서만 고릅니다.
- "{not_yet}"이면 무엇이 남았는지 분명히 쓰고, [앞서 알려 준 할 일]에서 아직 안 된 것부터 적습니다. 전력이 0이면 설비가 아직 켜지지 않은 것입니다.

{shape}
{{"verdict": "{back} 또는 {not_yet}",
 "title": "설비 이름과 결과를 24자 안으로. 보기: 3호기, 전압이 아직 낮습니다",
 "result": "두 문장. 첫 문장은 앞의 이상이 지금 어떻게 됐는지, 둘째 문장은 그렇게 본 값. 130자 안",
 "actions": ["할 일. 하나에 55자 안. 한 개에서 세 개"],
 "watch": "무엇을 더 지켜볼지 한 문장"}}""",

    "period": """[{when}의 숫자]
{facts}

{rules}
- 별일이 없었으면 없었다고 짧게 씁니다. '한 번 튀고 바로 돌아온 것'은 별일이 아닙니다.
- 이어진 이상은 무엇이 얼마나 이어졌고 '돌아옴'인지 '아직 이어지는 중'인지 가려서 씁니다. 까닭은 짐작하지 않습니다.
- 할 일은 '아직 이어지는 중'인 설비를 가서 보는 것과, 한 설비에서 같은 이상이 되풀이됐을 때 까닭을 찾는 것뿐입니다. 부품 이름을 지어내지 않습니다. 없으면 빈 목록입니다.
- '정상 작업이라고 알려 줌'과 '새로 배운 것'은 이상이 아닙니다. 제목에는 쓰지 않습니다. '새로 배운 것'이 있으면 그 설비의 기준이 어디까지 넓어졌는지 요약에 씁니다.
- 제목은 '돌아옴'이나 '아직 이어지는 중'인 것이 있으면 그것을, 없으면 "별일 없이 지나갔습니다"를 씁니다.
- 시각은 11:09처럼 적힌 모양 그대로 씁니다.

{shape}
{{"title": "이 시간에 가장 중요한 일. 26자 안. 보기: PM-3이 멈췄다가 돌아왔습니다",
 "summary": "공장 관리자에게 하는 보고. 두 문장이나 세 문장. 150자 안",
 "points": ["눈에 띈 것. 70자 안. 없으면 빈 목록, 많아도 세 개"],
 "actions": ["다음에 할 일. 55자 안. 없으면 빈 목록, 많아도 세 개"],
 "next": "다음 시간에 지켜볼 것 한 문장"}}""",
}

# 칸 이름 -> 글이면 (글자 수,), 목록이면 (하나의 글자 수, 적어도, 많아도)
SHAPES = {
    "incident": {"title": (40,), "problem": (220,), "causes": (140, 1, 3), "actions": (110, 2, 4), "risk": (140,), "level": (10,)},
    "check": {"verdict": (6,), "title": (40,), "result": (260,), "actions": (110, 1, 3), "watch": (140,)},
    "period": {"title": (44,), "summary": (300,), "points": (140, 0, 3), "actions": (110, 0, 3), "next": (140,)},
}


class Playbook:
    """대응 요령. LLM에게는 글 그대로 주고, LLM이 안 될 때는 칸마다 나눠서 쓴다."""

    def __init__(self, path: Path):
        parts = re.split(r"^## (.+?)\s*$", path.read_text(encoding="utf-8"), flags=re.M)
        self.parts = {name: body.strip() for name, body in zip(parts[1::2], parts[2::2])}
        self.common = self.parts.pop("모두")
        self.machines = dict(re.findall(r"^- (.+?): (.+)$", self.parts.pop("설비마다"), flags=re.M))

    def pick(self, new: list, case: list, together: bool) -> list[str]:
        """이 상황에 볼 대목들. 앞의 이상이 이어지다 멈춘 것이면 '앞의 것 -> 멈춤' 대목이 먼저다."""
        if together and (name := MANY + CHAIN + new[0].kind) in self.parts:      # 한꺼번에 멈췄으면 정전이나 비상 정지다
            return [name]
        out = [MANY] if together else [MILD] if all(r.grade == MILD for r in new) else []
        for r in new:
            before = [p.kind for p in case if p.id == r.id and p.start < r.start]
            out += [name for kind in reversed(before) if (name := kind + CHAIN + r.kind) in self.parts][:1] or [r.kind]
        return list(dict.fromkeys(out))

    def text(self, names: list[str]) -> str:
        """LLM에게 줄 글."""
        return "\n\n".join([self.common, *(self.parts[name] for name in names)])

    def tips(self, name: str) -> dict:
        """LLM 없이 보여 줄 것."""
        t = self.parts[name]

        def one(title: str) -> str:
            return re.search(rf"^{title}: (.+)$", t, flags=re.M)[1].strip()

        def many(title: str) -> list[str]:
            return re.findall(r"^- (.+)$", re.search(rf"^{title}:\n((?:- .+\n?)+)", t, flags=re.M)[1], flags=re.M)
        return {"problem": one("문제"), "causes": many("까닭"), "actions": many("할 일"), "risk": one("그냥 두면"), "level": one("급한 정도"), "later": many("돌아온 뒤")}


class Unusable(ValueError):
    """LLM의 답을 쓸 수 없는 까닭. 다시 시킬 때 그대로 알려 준다."""


# -- 답 검사 --
def clean(s: object, most: int) -> str:
    """화면에 그대로 나갈 글을 다듬는다."""
    s = re.sub(r"\s+", " ", re.sub(r"[*`#_]", "", str(s)))
    for a, b in (("→", "->"), ("·", ", "), ("…", "..."), ("∼", "~"), ("～", "~"), ("—", "-"), ("–", "-")):
        s = s.replace(a, b)
    s = re.sub(r"^\d+[.)]\s+", "", s.strip())
    s = re.sub(r"['\"‘’“”]*정상 작업이에요['\"‘’“”]*", "'정상 작업이에요'", s)      # 화면의 단추 이름이라는 것이 보이게
    return s if len(s) <= most else s[: most - 3].rstrip() + "..."


MEASURED = r"\s*(?:V|A|kW|kWh|%|초|분|시간|배|볼트|암페어|킬로와트|퍼센트)"


def made_up(text: str, given: str) -> set[str]:
    """준 글에 없는 숫자. 소수점을 줄여 쓴 것은 봐준다. '두 대', '3번'처럼 세는 작은 수도 봐주지만, 단위가 붙은 것은 봐주지 않는다."""
    def numbers(s: str) -> list[str]:
        return re.findall(r"\d[\d,]*(?:\.\d+)?", s)
    known = [float(n.replace(",", "")) for n in numbers(given)]
    out = set()
    for m in re.finditer(rf"(\d[\d,]*(?:\.\d+)?)({MEASURED})?", text):
        x, digits = float(m[1].replace(",", "")), len(m[1].partition(".")[2])
        if not any(abs(x - k) < 10 ** -digits for k in known) and (m[2] or x > 10):
            out.add(m[0].strip())
    return out


ELECTRIC = r"전기함|배전함|분전함|전선|단자|콘덴서|퓨즈|차단기|중성선|변압기|배선|결선"
HANDS = r"조[이여입]|풀[고어]|풉니|열[고어]|엽니|만[지져집]|교체|바[꾸꿉꿔]|갈아|끼[우웁워]|꽂|뽑|올[리립려]|내[리립려]|당[기깁겨]|연결"
CARE = r"전기 ?안전 ?관리자|자격|맡[기깁겨]|않습니다|마십시오|말고|떨어져|떨어졌|멀리"


def unsafe(actions: list[str]) -> str | None:
    """자격이 있는 사람에게 맡기지 않고 전기 부품을 만지라는 할 일."""
    return next((a for a in actions if re.search(ELECTRIC, a) and re.search(HANDS, a) and not re.search(CARE, a)), None)


def tidy(got: object, shape: dict[str, tuple], given: str) -> dict:
    """답이 정한 모양인지, 준 적 없는 숫자나 위험한 할 일이 없는지 본다."""
    if not isinstance(got, dict):
        raise Unusable("JSON 하나로 답하지 않았습니다")
    out: dict = {}
    for name, rule in shape.items():
        v = got.get(name)
        if len(rule) == 1:
            if not isinstance(v, str) or not v.strip():
                raise Unusable(f"{name} 칸이 비었습니다")
            out[name] = clean(v, rule[0])
        else:
            most, least, many = rule
            if not isinstance(v, list) or len(v) < least:
                raise Unusable(f"{name} 칸이 {least}개보다 적습니다")
            out[name] = [clean(x, most) for x in v[:many]]
    if "actions" in out:        # 원칙을 할 일로 베껴 적은 것은 빼고, '먼저' 하라는 것을 앞으로 옮긴다
        kept = [a for a in out["actions"] if not re.search(r"(만지는|여는) 일은 .*맡", a)]
        out["actions"] = sorted(kept or out["actions"], key=lambda a: "먼저" not in a)
    if "level" in out and out["level"] not in LEVELS:
        raise Unusable(f"level은 {', '.join(LEVELS)} 가운데 하나여야 합니다")
    if wrong := made_up(json.dumps(out, ensure_ascii=False), given):
        raise Unusable(f"준 적 없는 숫자를 썼습니다: {', '.join(sorted(wrong))}")
    if bad := unsafe(out.get("actions", [])):
        raise Unusable(f"'{bad}'는 위험합니다. 전기 안전관리자에게 맡긴다고 씁니다")
    return out


# -- 묻기 --
def ask(kind: str, agree=None, **parts) -> dict:
    """LLM에게 묻는다. agree: 코드가 잰 것과 어긋나면 까닭을 돌려주는 함수. 두 번 다 못 쓰겠으면 Unusable."""
    from common.llm import chat_json
    lists = {k: "\n".join(f"- {x}" for x in v) if isinstance(v, list) else v for k, v in parts.items()}
    prompt = ASK[kind].format(**lists, rules=RULES, no_clock=NO_CLOCK, shape=SHAPE, levels=", ".join(LEVELS), back=BACK, not_yet=NOT_YET)
    given = prompt.split(RULES)[0]          # 숫자는 여기 있는 것만 쓸 수 있다
    why = ""
    for _ in range(2):
        got = chat_json(prompt + why, provider=MODEL, system=SYSTEM, max_tokens=900, retries=1)
        try:
            out = tidy(got, SHAPES[kind], given)
            if agree and (no := agree(out)):
                raise Unusable(no)
            return out
        except Unusable as e:
            last, why = e, f"\n\n앞의 답은 쓸 수 없었습니다({e}). 고쳐서 다시 답합니다."
    raise last


def model_name() -> str:
    """지금 답하는 모델의 이름."""
    from common.llm import get_client
    return get_client(MODEL)[1]


if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))       # common 폴더를 찾게
