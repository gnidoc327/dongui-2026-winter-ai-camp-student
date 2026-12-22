"use client";
// 화면 계층: 모델과 노력치 도움말 (누르면 팝업). 숫자는 2026-12-22 에 두 사이트에서 옮겨 적은 것이다. 순위는 자주 바뀌니 링크에서 다시 본다.
import { useRef, type ReactNode } from "react";

const BENCH: [string, string][] = [
  ["gemini-3.8-flash", "95%"], ["gemini-3.6-flash", "93%"], ["solar-pro-4", "89%"], ["gemini-3.5-flash-lite", "84%"], ["gemini-3.1-flash-lite", "82%"],
  ["qwen3:4b", "52%"], ["gemma3:4b", "29%"], ["gemma3:1b", "24%"], ["solar-mini-4-5", "없음"],
];
const ARENA: [string, string, string][] = [
  ["gemini-3.8-flash", "13위", "1,497"], ["gemini-3.6-flash", "31위", "1,482"], ["gemini-3.5-flash-lite", "82위", "1,455"], ["gemini-3.1-flash-lite", "121위", "1,433"],
  ["solar-pro-4", "199위", "1,387"], ["gemma3:4b", "301위", "1,303"], ["solar-mini-4-5", "없음", ""], ["qwen3:4b", "없음", ""], ["gemma3:1b", "없음", ""],
];

const EFFORT_HELP: [string, string, string][] = [
  ["최소", "거의 바로 답함", "gemini-3.5-flash-lite의 기본"],
  ["낮음", "짧게 생각함", "표에서 숫자 하나 찾기, 짧은 요약"],
  ["보통", "조금 더 따져 봄", "두 기간 견주기"],
  ["높음", "오래 따져 봄. 느리고 토큰을 많이 씀", "원인 찾기, 순서 정하기"],
];

/** 누르면 뜨는 팝업. 바깥(어두운 곳)을 누르거나 Esc 를 눌러도 닫힌다 */
export function Popup({ open, title, children }: { open: string; title: string; children: ReactNode }) {
  const popup = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="helplink" onClick={() => popup.current?.showModal()}>{open}</button>
      <dialog ref={popup} className="popup" aria-label={title} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="popupbody">
          <div className="popuphead">
            <h2>{title}</h2>
            <button type="button" onClick={() => popup.current?.close()}>닫기</button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}

export default function ModelHelp() {
  return (
    <div className="helplinks">
      <Popup open="어떤 모델이 좋은가요? (성능 순위)" title="어떤 모델이 좋은가요?">
      <div className="ranks">
        <section>
          <h3>① 시험 점수로 매긴 순위</h3>
          <p className="muted">대학원 수준 과학 문제(GPQA Diamond) 정답률. 네 개 중 하나를 고르는 문제라 찍어도 25%입니다.</p>
          <table><tbody>{BENCH.map(([m, v]) => <tr key={m}><td>{m}</td><td>{v}</td></tr>)}</tbody></table>
          <a href="https://artificialanalysis.ai/leaderboards/models" target="_blank" rel="noreferrer">Artificial Analysis에서 보기</a>
        </section>
        <section>
          <h3>② 사용자 투표로 매긴 순위</h3>
          <p className="muted">이름을 가린 두 답 가운데 나은 쪽에 투표한 결과. 433개 모델 중 순위와 점수입니다.</p>
          <table><tbody>{ARENA.map(([m, r, v]) => <tr key={m}><td>{m}</td><td>{r}</td><td>{v}</td></tr>)}</tbody></table>
          <a href="https://arena.ai/leaderboard/chat/text" target="_blank" rel="noreferrer">Arena에서 보기</a>
        </section>
      </div>
      <p className="muted">2026-12-22 기준. Gemini 3.6·3.8 Flash는 노력치 &apos;높음&apos;으로 잰 값입니다. 순위가 높을수록 느리거나 한도가 적을 수 있습니다.</p>
      </Popup>
      <Popup open="노력치가 뭔가요?" title="노력치가 뭔가요?">
        <p>LLM이 답을 쓰기 전에 <b>속으로 얼마나 깊이 생각할지</b> 정하는 값입니다. 시험에서 바로 답을 적을지, 연습장에 풀어 보고 적을지를 고르는 것과 비슷합니다.</p>
        <table>
          <thead><tr><th>노력치</th><th>어떻게 답하나</th><th>언제 쓰나</th></tr></thead>
          <tbody>{EFFORT_HELP.map(([e, how, when]) => <tr key={e}><td>{e}</td><td>{how}</td><td>{when}</td></tr>)}</tbody>
        </table>
        <ul>
          <li><b>높다고 늘 더 맞는 것은 아닙니다.</b> 쉬운 질문은 답이 비슷하고 기다리는 시간만 늘어납니다. 어려운 질문에서 답이 아쉬울 때 올려 보세요.</li>
          <li><b>기본</b>은 모델마다 정해진 값입니다. 괄호 안에 그 값이 나옵니다. &apos;최소&apos;는 기본으로만 쓰이고 따로 고를 수는 없습니다.</li>
          <li>생각한 양도 토큰으로 셉니다. 그래서 높이면 무료 한도를 더 빨리 씁니다.</li>
          <li>노력치를 고르면 답 위에 &quot;🧠 생각한 내용&quot;이 나올 수 있습니다. 눌러서 펼쳐 보세요.</li>
          <li>고르는 칸은 Gemini와, Ollama 가운데 생각하기를 지원하는 모델(qwen3 등)에서만 나옵니다.</li>
        </ul>
        <a href="https://ai.google.dev/gemini-api/docs/thinking" target="_blank" rel="noreferrer">Gemini 문서에서 더 보기</a>
      </Popup>
    </div>
  );
}
