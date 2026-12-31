"""공장 사진 불량 판정: 두부, 다이캐스팅 사진으로 불량을 골라내고 얼마나 맞히는지 시험한다.   켜기: bash run.sh

공장 사진이 보이는 화면이다. 누구나 보게 열지 않는다(project/public.sh on 을 하지 않는다).
"""
import os
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))   # common 폴더를 찾게

import gradio as gr  # noqa: E402
import pandas as pd  # noqa: E402

import calc  # noqa: E402

STATE: dict[str, tuple] = {}   # 마지막으로 시험한 결과. '한 장 판정'이 이어서 쓴다


def choices(name: str, how: str):
    """다이캐스팅에서 '처음 보는 묶음'을 고르면 어느 묶음으로 시험할지 고르는 칸을 보여 준다."""
    found = calc.bundles(name)
    return gr.update(visible=bool(found)), gr.update(choices=found, value=found[-1] if found else None, visible=bool(found) and how == calc.UNSEEN)


def test(name: str, how: str, bundle: str | None, false_alarm: float):
    if how == calc.UNSEEN and not calc.bundles(name):
        how = calc.MIXED
    scored = calc.score(name, how, bundle)
    r = calc.judge(scored, false_alarm / 100)
    STATE["last"] = (scored, r)
    text = (f"### 불량 {r['ng']}장 가운데 **{r['found']}장({r['found'] / r['ng']:.0%})을 찾았습니다**\n"
            f"- 놓친 불량 {len(r['missed'])}장, 양품을 불량으로 잘못 본 것 {len(r['false'])}장 (양품 {r['ok']}장 가운데)\n"
            f"- 모두 양품이라고만 해도 정확도는 {r['ok'] / (r['ok'] + r['ng']):.0%}입니다. 그래서 정확도 대신 **찾은 비율**을 봅니다")
    if calc.bundles(name):
        text += ("\n- 지금은 " + (f"**학습에 한 번도 쓰지 않은 묶음**({bundle})으로 시험했습니다. 실제 공장에서 쓸 때와 가깝습니다" if how == calc.UNSEEN else
                              "같은 날 찍은 사진이 학습과 시험에 섞여 있습니다. **'처음 보는 묶음으로 시험하기'로도 꼭 해 봅니다.** 결과가 크게 다릅니다"))
    table = pd.DataFrame({"": ["실제 불량", "실제 양품"], "불량이라고 함": [r["found"], len(r["false"])], "양품이라고 함": [len(r["missed"]), r["ok"] - len(r["false"])]})
    return text, table, calc.names(r["missed"]), calc.names(r["false"])


def one():
    if "last" not in STATE:
        raise gr.Error("먼저 '시험하기'에서 단추를 누릅니다.")
    scored, r = STATE["last"]
    row = scored[scored.ng == (random.random() < 0.5)].sample(1).iloc[0]   # 불량과 양품이 반반 나오게
    said, truth = r["path_said"][row.path], bool(row.ng)
    mark = "맞혔습니다" if said == truth else "틀렸습니다"
    return row.path, (f"### 모델의 판정: **{'불량' if said else '양품'}** ({mark})\n- 불량 점수 {row.score:.2f} (기준선 {r['line']:.2f}보다 높으면 불량)\n"
                      f"- 사람이 매긴 답: {'불량' if truth else '양품'}")


with gr.Blocks(title="공장 사진 불량 판정") as demo:
    gr.Markdown("# 🔎 공장 사진 불량 판정\n사진을 고르고 **학습하고 시험하기**를 누릅니다. 학습에 쓰지 않은 사진으로만 시험합니다.")
    with gr.Tab("시험하기"):
        with gr.Row():
            name = gr.Dropdown(list(calc.SETS), value="두부", label="사진")
            how = gr.Radio([calc.MIXED, calc.UNSEEN], value=calc.MIXED, label="시험하는 방법", visible=False)
            bundle = gr.Dropdown([], label="시험할 묶음 (나머지로 학습)", visible=False, allow_custom_value=True)
            alarm = gr.Slider(1, 20, value=5, step=1, label="양품을 불량으로 잘못 봐도 되는 비율(%)")
        button = gr.Button("학습하고 시험하기", variant="primary")
        text = gr.Markdown()
        table = gr.Dataframe(label="맞힌 것과 틀린 것 (장)")
        missed = gr.Gallery(label="놓친 불량 (점수가 낮은 것부터)", columns=4, height=360)
        false = gr.Gallery(label="불량으로 잘못 본 양품 (점수가 높은 것부터)", columns=4, height=360)
    with gr.Tab("한 장 판정"):
        pick = gr.Button("아무 사진이나 한 장 판정하기", variant="primary")
        photo = gr.Image(label="사진", height=420)
        verdict = gr.Markdown()
    for box in (name, how):
        box.change(choices, [name, how], [how, bundle])
    button.click(test, [name, how, bundle, alarm], [text, table, missed, false], api_name="test")
    pick.click(one, None, [photo, verdict], api_name="one")

if __name__ == "__main__":
    demo.launch(server_name=os.environ.get("GRADIO_SERVER_NAME", "127.0.0.1"), server_port=int(os.environ.get("PORT", "7860")),
                allowed_paths=[str(calc.DATA)], show_error=True, inbrowser=True)
