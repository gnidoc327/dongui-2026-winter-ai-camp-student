// 챗봇이 단계마다 몇 초 걸렸는지 잰다. 서버(route.ts)가 답에 끼워 보내고 화면(ChatPanel.tsx)이 보여 준다.
import type { UIMessageChunk } from "ai";

export type Times = {
  said: number[]; // 글과 생각이 하나 끝날 때마다 걸린 초 (나온 순서대로)
  tools: Record<string, number>; // 도구 하나에 걸린 초. LLM 이 도구를 고르는 시간도 들어간다
  llm: number; // LLM 을 부른 횟수
  db: number; // 그 가운데 DB 를 읽은 초
  total?: number; // 질문을 받고 답이 끝날 때까지
};

/** 지나가는 답의 조각을 보고 시간을 재서 끼워 넣는다. 조각은 건드리지 않는다. from = 질문을 받은 때 */
export function withTimes(from: number) {
  const times: Times = { said: [], tools: {}, llm: 0, db: 0 };
  const asked: Record<string, number> = {}; // 도구를 부른 때
  let mark = from; // 지금 단계가 시작된 때
  const sec = (since: number) => (Date.now() - since) / 1000;
  return new TransformStream<UIMessageChunk, UIMessageChunk>({
    transform(chunk, out) {
      // 정해 둔 시간(route.ts 의 LIMIT)을 넘겨 끊긴 것. 조용히 끝내지 않고 오류로 알린다
      if (chunk.type === "abort") {
        out.enqueue({ type: "error", errorText: "LLM이 너무 오래 답하지 않아 멈췄습니다(시간 초과). LLM 회사의 서버가 붐빌 때 생깁니다. 다시 묻거나 gemini-3.5-flash-lite 처럼 가벼운 모델로 바꾸세요" });
        return;
      }
      const send = () => out.enqueue({ type: "message-metadata", messageMetadata: { times: structuredClone(times) } });
      if (chunk.type === "finish") { times.total = sec(from); send(); }
      out.enqueue(chunk);
      if (chunk.type === "start-step") {
        times.llm += 1;
      } else if (chunk.type === "finish-step") {
        mark = Date.now(); // 다음 단계의 시간에는 LLM 을 기다린 시간이 들어간다
      } else if (chunk.type === "text-end" || chunk.type === "reasoning-end") {
        times.said.push(sec(mark)); mark = Date.now(); send();
      } else if (chunk.type === "tool-input-available") {
        asked[chunk.toolCallId] = Date.now();
        if (times.llm === 0) mark = Date.now(); // LLM 없이 코드가 부른 도구 (gemma3)
      } else if (chunk.type === "tool-output-available" || chunk.type === "tool-output-error") {
        times.tools[chunk.toolCallId] = sec(mark);
        times.db += sec(asked[chunk.toolCallId] ?? Date.now());
        send();
      }
    },
  });
}
