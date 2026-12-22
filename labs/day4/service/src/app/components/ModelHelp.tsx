// 화면 계층: 모델 고르기 도움말. 숫자는 2026-12-22 에 두 사이트에서 옮겨 적은 것이다. 순위는 자주 바뀌니 링크에서 다시 본다.
const BENCH: [string, string][] = [
  ["gemini-3.8-flash", "95%"], ["gemini-3.6-flash", "93%"], ["solar-pro-4", "89%"], ["gemini-3.5-flash-lite", "84%"], ["gemini-3.1-flash-lite", "82%"],
  ["qwen3:4b", "52%"], ["gemma3:4b", "29%"], ["gemma3:1b", "24%"], ["solar-mini-4-5", "값 없음"],
];
const ARENA: [string, string, string][] = [
  ["gemini-3.8-flash", "13위", "1,497"], ["gemini-3.6-flash", "31위", "1,482"], ["gemini-3.5-flash-lite", "82위", "1,455"], ["gemini-3.1-flash-lite", "121위", "1,433"],
  ["solar-pro-4", "199위", "1,387"], ["gemma3:4b", "301위", "1,303"], ["solar-mini-4-5 · qwen3:4b · gemma3:1b", "순위 없음", ""],
];

export default function ModelHelp() {
  return (
    <details className="help">
      <summary>어떤 모델이 좋은가요? (성능 순위)</summary>
      <h3>① 시험 점수로 매긴 순위</h3>
      <p className="muted">대학원 수준 과학 문제(GPQA Diamond) 정답률. 네 개 중 하나를 고르는 문제라 찍어도 25%입니다.</p>
      <table><tbody>{BENCH.map(([m, v]) => <tr key={m}><td>{m}</td><td>{v}</td></tr>)}</tbody></table>
      <a href="https://artificialanalysis.ai/leaderboards/models" target="_blank" rel="noreferrer">Artificial Analysis에서 보기</a>
      <h3>② 사용자 투표로 매긴 순위</h3>
      <p className="muted">이름을 가린 두 답 가운데 나은 쪽에 투표한 결과. 433개 모델 중 순위와 점수입니다.</p>
      <table><tbody>{ARENA.map(([m, r, v]) => <tr key={m}><td>{m}</td><td>{r}</td><td>{v}</td></tr>)}</tbody></table>
      <a href="https://arena.ai/leaderboard/chat/text" target="_blank" rel="noreferrer">Arena에서 보기</a>
      <p className="muted">2026-12-22 기준. Gemini 3.6·3.8 Flash는 노력치 &apos;높음&apos;으로 잰 값입니다. 순위가 높을수록 느리거나 한도가 적을 수 있습니다.</p>
    </details>
  );
}
