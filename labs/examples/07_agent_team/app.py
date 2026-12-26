"""예제 7. 에이전트 팀 (역할이 다른 에이전트 여럿이 도구를 쓰고, 서로 따지고, 하나로 정리)

팀 세 개가 들어 있다. 분석 팀은 노트북 3-5의 Orchestrator + 전문가이고, 나머지 둘은 제안 -> 반박 -> 고친 제안 -> 판정 순서로 토론한다.

실행:  labs 폴더에서  uv run python examples/07_agent_team/app.py
LLM:   labs/.env 의 LLM_PROVIDER (gemini 권장. 질문 하나에 LLM을 6~15번 부른다)
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import _shared  # noqa: E402

import gradio as gr  # noqa: E402

import team_tools as T  # noqa: E402
from common import agents as A  # noqa: E402
from common.agents import Agent  # noqa: E402
from common.llm import chat, get_provider  # noqa: E402


def tools(*fns):
    return {f.__name__: f for f in fns}


# ── 팀 만들기: 이름, 역할, 쓸 수 있는 도구. 여기를 고치면 다른 팀이 된다 ──
def analysis_team():
    team = A.make_specialists()
    team["문서 담당"].tools = tools(T.read_docs)   # 벡터 DB 없이 돌게 바꿔 끼움
    return team


DEBATES = {
    "절감 토론 팀 (주제 5)": [
        Agent("제안 담당", "전기요금을 줄일 방법을 하나만 골라 제안합니다. 설비 이름과, shift_saving 도구가 알려 준 아끼는 금액(원)을 꼭 말합니다.",
              tools(T.month_summary, T.shift_saving, T.sunday_usage)),
        Agent("반박 담당", "제안을 그대로 믿지 않고 약점을 찾습니다. 생산 일정과 설비 매뉴얼을 확인해, 안 되는 이유나 빠진 조건을 꼭 하나 말합니다.",
              tools(T.production_schedule, T.read_docs)),
    ],
    "피크 협상 팀 (주제 7)": [
        Agent("에너지 담당", "비싼 시간대(최대부하)의 전기를 밤으로 옮기자고 주장합니다. 설비 하나와 옮길 비율(%), shift_saving 도구가 알려 준 아끼는 금액(원)을 말합니다.",
              tools(T.month_summary, T.shift_saving)),
        Agent("생산 담당", "생산에 차질이 없어야 한다는 쪽입니다. 그 설비의 가동 시간과 하루에 남는 시간을 확인해, 받아들일 수 있는 비율과 꼭 지켜야 할 조건 하나를 말합니다.",
              tools(T.production_schedule, T.read_docs)),
    ],
}
QUESTIONS = {   # 팀을 고르면 채워지는 예시 질문
    "분석 팀 (주제 10)": "3월 14일 분쇄기(1)이 이상한데 원인과 조치 방법을 알려 줘.",
    "절감 토론 팀 (주제 5)": "2025-03 전기요금을 줄일 방법을 하나 정해 줘.",
    "피크 협상 팀 (주제 7)": "2025-01에 PM-3 전기를 밤으로 얼마나 옮길까?",
}


def tool_lines(agent) -> list[str]:
    return [f"🔧 [{agent.name}] {x['tool']}({json.dumps(x['args'], ensure_ascii=False)})\n   -> "
            f"{json.dumps(x['result'], ensure_ascii=False, default=str)[:260]}" for x in agent.log if "tool" in x]


def check_numbers(report: str, evidence: str) -> str:
    """리포트의 숫자가 근거(질문, 도구 결과)에 있는지 코드로 확인한다. 있는 숫자를 엉뚱한 뜻으로 쓴 것까지는 못 잡는다."""
    def numbers(text):
        return {float(n.replace(",", "")) for n in re.findall(r"\d[\d,]*(?:\.\d+)?", text) if n.strip(",")}
    known = numbers(evidence)
    unknown = sorted(n for n in numbers(report) if n > 10 and not any(abs(n - k) <= 0.5 for k in known))
    if unknown:
        return "⚠️ 숫자 확인: 도구 결과에 없는 숫자가 있습니다 (" + ", ".join(f"{n:,.10g}" for n in unknown) + "). 그대로 믿지 말고 도구 기록과 견줘 보세요."
    return "✅ 숫자 확인: 리포트의 숫자가 모두 도구 결과나 질문에 있습니다. 뜻까지 맞는지는 사람이 봅니다."


def run(team_name: str, question: str):
    """에이전트가 한 명 끝날 때마다 화면을 새로 고친다."""
    talk, log, facts = [{"role": "user", "content": question}], [], [question, A.DATE_HINT]   # facts: 숫자 확인에 쓰는, 줄이지 않은 도구 결과

    def note(agent):
        log.extend(tool_lines(agent))
        facts.append(json.dumps(agent.log, ensure_ascii=False, default=str))

    def say(name, text):
        talk.append({"role": "assistant", "content": str(text), "metadata": {"title": name}})
        return talk, "\n".join(log), "팀이 일하는 중..."

    if team_name.startswith("분석"):
        boss = A.Orchestrator(analysis_team())
        chosen = boss.route(question)
        yield say("🧭 Orchestrator(지휘자)", "이 질문은 " + ", ".join(chosen) + "에게 맡깁니다.")
        answers = {}
        for name in chosen:
            agent = boss.experts[name]
            answers[name] = agent.run(question, verbose=False)
            note(agent)
            yield say(f"👤 {name}", answers[name])
        closing = "당신은 지휘자입니다. 전문가들의 답을 모아 정리하세요."
        order = "한 줄 결론 -> 근거(전문가별 한 줄) -> 할 일 1~3개"
    else:
        first, *others = DEBATES[team_name]   # 맨 앞이 제안하고, 나머지가 차례로 의견을 낸다 (몇 명이든 된다)
        proposal = first.run(question, verbose=False)
        note(first)
        yield say(f"🙋 {first.name}", proposal)
        opinions = {}
        for agent in others:
            opinions[agent.name] = agent.run(f"{question}\n{first.name}의 제안: {proposal}\n이 제안에 문제가 없는지 도구로 확인하고 의견을 말하세요.", verbose=False)
            note(agent)
            yield say(f"🤔 {agent.name}", opinions[agent.name])
        revised = first.run(f"{question}\n내가 했던 제안: {proposal}\n다른 담당의 의견: {json.dumps(opinions, ensure_ascii=False)}\n"
                            "의견에서 맞는 점을 받아들여 제안을 고치세요. 설비나 비율을 바꾸면 아끼는 금액을 도구로 다시 계산하세요.", verbose=False)
        note(first)
        yield say(f"🙋 {first.name} (고친 제안)", revised)
        answers = {first.name: proposal, **opinions, f"{first.name}의 고친 제안": revised}
        closing = "당신은 어느 편도 아닌 조정자입니다. 담당들의 말을 보고 결정하세요."
        order = "결정 한 줄 -> 그렇게 정한 까닭 -> 실행 전에 사람이 확인할 것 1~2개"
    report = chat(f"""{closing}
질문: {question}
나온 말: {json.dumps(answers, ensure_ascii=False)}
도구 기록: {chr(10).join(log)}

형식: {order}
짧은 한국어 마크다운으로 쓰고, 숫자는 위에 있는 것만 그대로 옮기세요. 새로 계산하지 마세요.""", temperature=0.0, max_tokens=700)
    yield talk, "\n".join(log), report + "\n\n" + check_numbers(report, "\n".join(facts))


with gr.Blocks(title="공장 에너지 에이전트 팀") as demo:
    TEAMS = ["분석 팀 (주제 10)", *DEBATES]   # DEBATES 에 팀을 더하면 목록에도 나온다
    gr.Markdown(f"# 👥 공장 에너지 에이전트 팀\nLLM: `{get_provider().name}` · 데이터: 수업용 데이터 (2024-12 ~ 2025-04) · 답이 나올 때까지 10초~1분 걸립니다")
    with gr.Row():
        team = gr.Dropdown(TEAMS, value=TEAMS[0], label="팀", scale=1)
        question = gr.Textbox(QUESTIONS[TEAMS[0]], label="질문 (날짜나 달을 넣어서)", scale=3)
        go = gr.Button("팀에게 맡기기", variant="primary", scale=1)
    with gr.Row():
        talk = gr.Chatbot(label="에이전트들이 주고받은 말", height=520, scale=3)
        with gr.Column(scale=2):
            result = gr.Markdown("여기에 마지막 정리가 나옵니다.", container=True, label="정리", show_label=True)
            tool_log = gr.Textbox(label="에이전트가 부른 도구와 결과", lines=12, max_lines=12)
    team.change(lambda t: QUESTIONS.get(t, ""), team, question, api_name=False)
    go.click(run, [team, question], [talk, tool_log, result], api_name="run")

if __name__ == "__main__":
    _shared.launch(demo)
