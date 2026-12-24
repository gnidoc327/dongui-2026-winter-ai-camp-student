"use client";
// 화면 계층: 도우미의 답 하나. 조회 과정(접어 둠) → 답(마크다운) → 걸린 시간과 단추
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { useState, type ReactNode } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Times } from "@/lib/times";

// 도구 이름을 사람이 읽는 말로. 도구를 늘리면(src/lib/agent.ts) 여기에도 한 줄 넣는다.
export const TOOL_NAMES: Record<string, string> = { usageByEquipment: "설비별 사용량 조회", usageByDay: "날짜별 사용량 조회" };

const seconds = (s?: number) => (s === undefined ? "" : `${s < 10 ? s.toFixed(1) : Math.round(s)}초`);
const Took = ({ children }: { children: string }) => (children ? <span className="took">{children}</span> : null);
export const timesOf = (m?: UIMessage) => (m?.metadata as { times?: Times } | undefined)?.times;

// LLM 이 쓴 글이다. 그림은 빼고(밖의 주소를 부르지 않게), 링크는 새 창으로, 표는 넘치면 옆으로 밀어 보게 한다
const show = {
  a: ({ href, children }: { href?: string; children?: ReactNode }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>,
  table: ({ children }: { children?: ReactNode }) => <div className="scroll"><table>{children}</table></div>,
};

export default function Answer({ message, live, onRetry }: { message: UIMessage; live: boolean; onRetry?: () => void }) {
  const [copied, setCopied] = useState(false);
  const { parts } = message;
  const times = timesOf(message);
  // 서버는 글과 생각이 끝난 순서대로 초를 보낸다. 몇 번째 글인지 세어 짝을 맞춘다
  const said = (i: number) => seconds(times?.said[parts.slice(0, i).filter((p) => p.type === "text" || p.type === "reasoning").length]);

  const lastTool = parts.findLastIndex((p) => isToolUIPart(p));
  const steps = parts.map((p, i) => {
    if (p.type === "text") return i < lastTool ? <li key={i}>💭 {p.text.trim() || "쓸 도구를 골랐습니다"} <Took>{said(i)}</Took></li> : null;
    // 모델이 생각한 내용의 요약 (노력치를 고르면 온다. Gemini 는 영어로 주기도 한다)
    if (p.type === "reasoning") return p.text.trim() ? <li key={i}><details><summary>🧠 생각한 내용 <Took>{said(i)}</Took></summary><pre>{p.text.trim()}</pre></details></li> : null;
    if (!isToolUIPart(p)) return null;
    const { start, end } = (p.input ?? {}) as { start?: string; end?: string };
    const when = start ? ` (${start}${end && end !== start ? ` ~ ${end}` : ""})` : "";
    const name = TOOL_NAMES[getToolName(p)] ?? getToolName(p);
    const took = <Took>{seconds(times?.tools[p.toolCallId])}</Took>;
    if (p.state === "output-error") return <li key={i} className="error">⚠️ {name}{when}: {p.errorText} {took}</li>;
    if (p.state !== "output-available") return <li key={i}>🔧 {name}{when}</li>;
    // 도구가 돌려준 표. 눌러서 펼치면 LLM 이 본 숫자를 그대로 볼 수 있다
    const { 읽은기간, 전체, 자료 = [] } = (p.output ?? {}) as { 읽은기간?: string; 전체?: object; 자료?: object[] };
    return (
      <li key={i}>
        <details>
          <summary>✅ {name} ({읽은기간}), {자료.length}줄 {took}</summary>
          <pre>{(전체 ? [전체, ...자료] : 자료).map((row) => Object.entries(row).map(([k, v]) => (typeof v === "number" ? `${k} ${v}` : v)).join(", ")).join("\n")}</pre>
        </details>
      </li>
    );
  }).filter(Boolean);
  const text = parts.slice(lastTool + 1).map((p) => (p.type === "text" ? p.text : "")).join("");
  const reads = parts.filter((p) => isToolUIPart(p) && p.state === "output-available").length;

  return (
    <article className="answer">
      {steps.length > 0 && (live
        ? <ol className="steps">{steps}</ol>
        : <details className="process"><summary>조회 과정 보기 (DB 조회 {reads}번)</summary><ol className="steps">{steps}</ol></details>)}
      {text && <div className="markdown"><Markdown remarkPlugins={[[remarkGfm, { singleTilde: false }]]} disallowedElements={["img"]} components={show}>{text}</Markdown></div>}
      {!live && times?.total !== undefined && (
        <footer>
          <span>⏱ 모두 {seconds(times.total)} (마지막 답 {seconds(times.said.at(-1))}, LLM {times.llm}번 부름, DB 읽기 {seconds(times.db)})</span>
          <button type="button" className="quiet" onClick={async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "복사됨" : "복사"}</button>
          {onRetry && <button type="button" className="quiet" onClick={onRetry}>다시 답하기</button>}
        </footer>
      )}
    </article>
  );
}
