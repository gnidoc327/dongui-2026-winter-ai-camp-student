"use client";
// 화면 계층: AI 챗봇 (Vercel AI SDK, /api/chat 사용)
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart, type ChatTransport, type UIMessage } from "ai";
import { useEffect, useState } from "react";
import type { Period } from "@/lib/dates";
import { keyHeaders, parseKey, readKeyText } from "@/lib/llmKey";
import type { Times } from "@/lib/times";
import KeyPanel from "./KeyPanel";
import ModelHelp from "./ModelHelp";

// 질문을 보내는 곳. Gemini·Upstage 는 우리 서버로, Ollama 는 브라우저에서 바로 (서버에서는 내 노트북이 보이지 않아서)
const server = new DefaultChatTransport({ api: "/api/chat", headers: keyHeaders });
const transport: ChatTransport<UIMessage> = {
  sendMessages: async (o) => (parseKey(readKeyText())?.provider === "ollama" ? (await import("@/lib/ollama")).askOllama(o) : server.sendMessages(o)),
  reconnectToStream: async () => null,
};

// 도구 이름을 사람이 읽는 말로. 도구를 늘리면(src/lib/agent.ts) 여기에도 한 줄 넣는다.
const TOOL_NAMES: Record<string, string> = { usageByEquipment: "설비별 사용량 조회", usageByDay: "날짜별 사용량 조회" };

/** 지금 무엇을 하는 중인지. 서버가 실제로 보내 온 마지막 조각을 보고 정한다 */
function nowDoing(last?: UIMessage): string {
  const p = last?.role === "assistant" ? last.parts.at(-1) : undefined;
  if (!p) return "🤔 질문을 읽고 생각하는 중…";
  if (isToolUIPart(p)) {
    if (p.state === "input-streaming") return "🧰 쓸 도구를 고르는 중…";
    if (p.state === "input-available") return `🔧 ${TOOL_NAMES[getToolName(p)] ?? getToolName(p)} 도구를 부르는 중…`;
    return "🤔 결과를 보고 생각하는 중…";
  }
  return p.type === "text" ? "✍️ 쓰는 중…" : "🤔 생각하는 중…";
}

const seconds = (s?: number) => (s === undefined ? "" : `${s < 10 ? s.toFixed(1) : Math.round(s)}초`);

/** 화면에 나타난 때부터 지난 시간. 0.1초마다 바뀐다 */
function Clock() {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const from = Date.now();
    const timer = setInterval(() => setSec((Date.now() - from) / 1000), 100);
    return () => clearInterval(timer);
  }, []);
  return <>{seconds(sec)}</>;
}

/** 도우미의 답: 도구를 부르기 전의 글은 '생각', 도구는 '단계', 마지막 글은 '답'으로 보여 준다 */
function Answer({ message }: { message: UIMessage }) {
  const { parts } = message;
  const times = (message.metadata as { times?: Times } | undefined)?.times;
  // 서버는 글과 생각이 끝난 순서대로 초를 보낸다. 몇 번째 글인지 세어 짝을 맞춘다
  const said = (i: number) => seconds(times?.said[parts.slice(0, i).filter((p) => p.type === "text" || p.type === "reasoning").length]);
  const lastTool = parts.findLastIndex((p) => isToolUIPart(p));
  const steps = parts.map((p, i) => {
    if (p.type === "text") return i < lastTool ? <div key={i} className="step">💭 {p.text.trim()} <Took>{said(i)}</Took></div> : <span key={i}>{p.text}</span>;
    // 모델이 생각한 내용의 요약 (노력치를 고르면 온다. Gemini 는 영어로 주기도 한다)
    if (p.type === "reasoning") return p.text.trim() ? <details key={i} className="step"><summary>🧠 생각한 내용 <Took>{said(i)}</Took></summary><pre>{p.text.trim()}</pre></details> : null;
    if (!isToolUIPart(p)) return null;
    const { start, end } = (p.input ?? {}) as { start?: string; end?: string };
    const when = start ? ` (${start}${end && end !== start ? ` ~ ${end}` : ""})` : "";
    const took = seconds(times?.tools[p.toolCallId]);
    const title = `${TOOL_NAMES[getToolName(p)] ?? getToolName(p)}${when}`;
    if (p.state === "output-error") return <div key={i} className="step error">⚠️ {title}: {p.errorText} <Took>{took}</Took></div>;
    if (p.state !== "output-available") return <div key={i} className="step">🔧 {title}</div>;
    // 도구가 돌려준 표. 눌러서 펼치면 LLM 이 본 숫자를 그대로 볼 수 있다
    const { 읽은기간, 자료 = [] } = (p.output ?? {}) as { 읽은기간?: string; 자료?: object[] };
    return (
      <details key={i} className="step">
        <summary>✅ {TOOL_NAMES[getToolName(p)] ?? getToolName(p)} ({읽은기간}) · {자료.length}줄 <Took>{took}</Took></summary>
        <pre>{자료.map((row) => Object.entries(row).map(([k, v]) => (typeof v === "number" ? `${k} ${v}` : v)).join(" · ")).join("\n")}</pre>
      </details>
    );
  });
  return (
    <>
      {steps}
      {times?.total !== undefined && <p className="total">⏱ 모두 {seconds(times.total)} (마지막 답 {seconds(times.said.at(-1))}, LLM {times.llm}번 부름, DB 읽기 {seconds(times.db)})</p>}
    </>
  );
}

const Took = ({ children }: { children: string }) => (children ? <span className="took">{children}</span> : null);

// 눌러서 바로 물을 수 있는 예시. 내 주제에 맞게 바꿔 보세요.
const EXAMPLES = [
  "지난주 전기를 가장 많이 쓴 설비 3개와 역률이 낮은 설비를 알려 줘",
  "지난주 전력 사용을 세 줄 리포트로 써 줘",
  "3월과 4월을 견줘서 사용량이 늘어난 설비를 찾아 줘",
  "화면에서 고른 기간에 평소와 다르게 많이 쓴 날이 있어?",
  "역률이 낮은 설비부터 고친다면 어떤 순서가 좋을까?",
];

// LLM 서버가 붐빌 때(503) 저절로 다시 묻는 횟수와 간격. 다른 오류는 다시 물어도 같으니 단추로만 묻는다
const AUTO_RETRY = 2;
const RETRY_SECONDS = 8;

export default function ChatPanel({ period }: { period: Period }) {
  const [chatNo, setChatNo] = useState(0); // 번호가 바뀌면 빈 대화로 새로 시작한다
  const { messages, sendMessage, regenerate, stop, status, error } = useChat({
    id: `chat-${chatNo}`,
    transport,
  });
  const [input, setInput] = useState("");
  // 오류가 난 뒤에도(status "error") 다시 물어볼 수 있게, 답을 받는 중일 때만 막는다
  const busy = status === "submitted" || status === "streaming";

  // 질문과 함께, 왼쪽에서 고른 기간도 보낸다
  const ask = (text: string) => { setTries(0); sendMessage({ text }, { body: { period } }); };

  const [tries, setTries] = useState(0);
  // 답이 끝났다는 표시(전체 시간) 없이 멈춘 답. 연결이 끊긴 것이다
  const last = messages.at(-1);
  const cut = !busy && !error && last?.role === "assistant" && (last.metadata as { times?: Times } | undefined)?.times?.total === undefined;
  const waiting = !!error?.message.includes("(503)") && tries < AUTO_RETRY;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => { setTries((n) => n + 1); regenerate({ body: { period } }); }, RETRY_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [waiting, regenerate, period]);

  const clear = () => { stop(); setTries(0); setInput(""); setChatNo((n) => n + 1); };

  return (
    <section className="card chat">
      <div className="chathead">
        <h2>에너지 도우미 (AI)</h2>
        {messages.length > 0 && <button type="button" onClick={clear}>대화 지우기</button>}
      </div>
      <KeyPanel />
      <ModelHelp />
      <div className="messages">
        {messages.length === 0 && (
          <div className="examples">
            <p className="muted">이렇게 물어보세요 (누르면 바로 묻습니다)</p>
            {EXAMPLES.map((q) => <button key={q} type="button" onClick={() => ask(q)}>{q}</button>)}
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.role === "user" ? "msg user" : "msg ai"}>
            {m.role === "user" ? m.parts.map((p, i) => (p.type === "text" ? <span key={i}>{p.text}</span> : null)) : <Answer message={m} />}
          </div>
        ))}
        {busy && (
          <p className="step now">
            {/* key 가 바뀌면 시계가 0부터 다시 간다: 단계마다 새로 재는 것 */}
            {nowDoing(messages.at(-1))} <Clock key={`${messages.length}-${messages.at(-1)?.parts.length}-${nowDoing(messages.at(-1))}`} /> · 전체 <Clock />
          </p>
        )}
        {waiting && <p className="step now">⏳ LLM 서버가 붐빕니다(503). {RETRY_SECONDS}초 뒤 저절로 다시 묻습니다 ({tries + 1}/{AUTO_RETRY})</p>}
        {((error && !waiting) || cut) && (
          <p className="error">
            오류: {error?.message ?? "답이 중간에 끊겼습니다."} <button type="button" onClick={() => regenerate({ body: { period } })}>다시 묻기</button>
          </p>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) {
            ask(input);
            setInput("");
          }
        }}
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="질문을 입력하세요" disabled={busy} />
        <button type="submit" disabled={busy}>보내기</button>
      </form>
    </section>
  );
}
