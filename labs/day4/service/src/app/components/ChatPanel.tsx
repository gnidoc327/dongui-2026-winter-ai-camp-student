"use client";
// 화면 계층: AI 챗봇 (Vercel AI SDK). 답 하나의 모양은 Answer.tsx 에 있다.
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart, type ChatTransport, type UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import type { Period } from "@/lib/dates";
import { keyHeaders, parseKey, readKeyText } from "@/lib/llmKey";
import Answer, { timesOf, TOOL_NAMES } from "./Answer";
import KeyPanel from "./KeyPanel";
import ModelHelp from "./ModelHelp";

// 질문을 보내는 곳. Gemini·Upstage 는 우리 서버로, Ollama 는 브라우저에서 바로 (서버에서는 내 노트북이 보이지 않아서)
const server = new DefaultChatTransport({ api: "/api/chat", headers: keyHeaders });
const transport: ChatTransport<UIMessage> = {
  sendMessages: async (o) => (parseKey(readKeyText())?.provider === "ollama" ? (await import("@/lib/ollama")).askOllama(o) : server.sendMessages(o)),
  reconnectToStream: async () => null,
};

/** 지금 무엇을 하는 중인지. 서버가 실제로 보내 온 마지막 조각을 보고 정한다 */
function nowDoing(last?: UIMessage): string {
  const p = last?.role === "assistant" ? last.parts.at(-1) : undefined;
  if (!p) return "질문을 읽고 생각하는 중";
  if (isToolUIPart(p)) {
    if (p.state === "input-streaming") return "쓸 도구를 고르는 중";
    if (p.state === "input-available") return `${TOOL_NAMES[getToolName(p)] ?? getToolName(p)} 도구를 부르는 중`;
    return "결과를 보고 생각하는 중";
  }
  return p.type === "text" ? "쓰는 중" : "생각하는 중";
}

/** 화면에 나타난 때부터 지난 시간. 0.1초마다 바뀐다 */
function Clock() {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const from = Date.now();
    const timer = setInterval(() => setSec((Date.now() - from) / 1000), 100);
    return () => clearInterval(timer);
  }, []);
  return <>{sec < 10 ? sec.toFixed(1) : Math.round(sec)}초</>;
}

const SLOW_SECONDS = 20;
/** 한 단계가 오래 걸리면, 느린 것인지 안 되는 것인지 알아보는 방법을 알려 준다 */
function SlowHint() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, []);
  return slow && <p className="muted">{SLOW_SECONDS}초가 넘었습니다. 위의 <b>연결 테스트</b>를 누르면 느린 것인지 안 되는 것인지 알 수 있습니다. 기다리는 답은 그대로 이어집니다.</p>;
}

// 눌러서 바로 물을 수 있는 예시. 내 주제에 맞게 바꿔 보세요.
const EXAMPLES = [
  "지난주 전기를 가장 많이 쓴 설비 3개와 역률이 낮은 설비를 알려 줘",
  "지난주 전력 사용을 세 줄 리포트로 써 줘",
  "3월과 4월을 견줘서 사용량이 늘어난 설비를 찾아 줘",
  "화면에서 고른 기간에 평소와 다르게 많이 쓴 날이 있어?",
  "역률이 낮은 설비부터 고친다면 어떤 순서가 좋을까?",
];
// 답을 받은 뒤 이어서 물을 만한 것
const NEXT = ["표로 정리해 줘", "가장 눈에 띄는 점 하나만 짚어 줘", "다음에 무엇을 확인하면 좋을까?"];

// LLM 서버가 붐빌 때(503) 저절로 다시 묻는 횟수와 간격. 다른 오류는 다시 물어도 같으니 단추로만 묻는다
const AUTO_RETRY = 2;
const RETRY_SECONDS = 8;

export default function ChatPanel({ period }: { period: Period }) {
  const [chatNo, setChatNo] = useState(0); // 번호가 바뀌면 빈 대화로 새로 시작한다
  const { messages, sendMessage, regenerate, stop, status, error } = useChat({ id: `chat-${chatNo}`, transport });
  const [input, setInput] = useState("");
  const [tries, setTries] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [away, setAway] = useState(false); // 위로 올려 읽는 중인지
  // 오류가 난 뒤에도(status "error") 다시 물어볼 수 있게, 답을 받는 중일 때만 막는다
  const busy = status === "submitted" || status === "streaming";
  const last = messages.at(-1);

  // 질문과 함께, 왼쪽에서 고른 기간도 보낸다
  const body = { period };
  const begin = () => { setTries(0); setStopped(false); setAway(false); };
  const ask = (text: string) => { begin(); sendMessage({ text }, { body }); };
  const again = () => { begin(); regenerate({ body }); };
  const clear = () => { stop(); begin(); setInput(""); setChatNo((n) => n + 1); };
  const send = () => { if (input.trim() && !busy) { ask(input.trim()); setInput(""); } };

  // 답이 끝났다는 표시(전체 시간) 없이 멈춘 답. 연결이 끊긴 것이다
  const cut = !busy && !error && !stopped && last?.role === "assistant" && timesOf(last)?.total === undefined;
  const waiting = !!error?.message.includes("(503)") && tries < AUTO_RETRY;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => { setTries((n) => n + 1); regenerate({ body: { period } }); }, RETRY_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [waiting, regenerate, period]);

  // 새 글이 오면 맨 아래를 따라간다. 사용자가 위로 올려 읽는 중이면 그대로 둔다
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!away && list.current) list.current.scrollTop = list.current.scrollHeight; }, [messages, status, waiting, away]);

  return (
    <section className="card chat">
      <header className="chathead">
        <h2>에너지 도우미 (AI)</h2>
        {messages.length > 0 && <button type="button" className="quiet" onClick={clear}>대화 지우기</button>}
      </header>
      <KeyPanel />
      <ModelHelp />
      <div
        className="messages" ref={list} role="log" aria-label="대화"
        onScroll={(e) => {
          const { scrollHeight, scrollTop, clientHeight } = e.currentTarget;
          setAway(scrollHeight - scrollTop - clientHeight > 40);
        }}
      >
        {messages.length === 0 && (
          <div className="examples">
            <p className="muted">이렇게 물어보세요. 왼쪽에서 고른 기간을 도우미도 함께 봅니다.</p>
            {EXAMPLES.map((q) => <button key={q} type="button" onClick={() => ask(q)}>{q}</button>)}
          </div>
        )}
        {messages.map((m) => m.role === "user"
          ? <p key={m.id} className="question">{m.parts.map((p) => (p.type === "text" ? p.text : "")).join("")}</p>
          : <Answer key={m.id} message={m} live={busy && m === last} onRetry={!busy && m === last ? again : undefined} />)}
        {busy && (
          <p className="now" role="status">
            {/* key 가 바뀌면 시계가 0부터 다시 간다: 단계마다 새로 재는 것 */}
            <i aria-hidden="true" />{nowDoing(last)} <span aria-hidden="true"><Clock key={`${messages.length}-${last?.parts.length}-${nowDoing(last)}`} />, 전체 <Clock /></span>
          </p>
        )}
        {busy && <SlowHint key={`slow-${messages.length}-${last?.parts.length}`} />}
        {waiting && <p className="now"><i aria-hidden="true" />LLM 서버가 붐빕니다(503). {RETRY_SECONDS}초 뒤 저절로 다시 묻습니다 ({tries + 1}/{AUTO_RETRY})</p>}
        {((error && !waiting) || cut) && (
          <div className="trouble" role="alert">
            <p>{error?.message ?? "답이 중간에 끊겼습니다."}</p>
            <button type="button" onClick={again}>다시 묻기</button>
          </div>
        )}
        {!busy && !error && !cut && last?.role === "assistant" && (
          <div className="next">{NEXT.map((q) => <button key={q} type="button" onClick={() => ask(q)}>{q}</button>)}</div>
        )}
      </div>
      {away && <button type="button" className="toend" onClick={() => setAway(false)}>맨 아래로</button>}
      <form className="ask" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <textarea
          value={input} rows={1} placeholder="전력 사용에 대해 물어보세요" aria-label="질문"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            // 한글을 조합하는 중의 Enter 는 글자를 끝내는 것이라 보내지 않는다. 줄을 바꾸려면 Shift+Enter
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); }
          }}
        />
        {busy
          ? <button type="button" className="stop" onClick={() => { setStopped(true); stop(); }}>멈추기</button>
          : <button type="submit" disabled={!input.trim()}>보내기</button>}
      </form>
    </section>
  );
}
