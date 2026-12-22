"use client";
// 화면 계층: 연결 테스트 단추. 고른 모델이 안 되는 것인지, 되는데 느린 것인지 알려 준다.
import { useState } from "react";
import { keyHeaders, type LlmKey, type TestResult } from "@/lib/llmKey";

export default function ModelTest({ llm }: { llm: LlmKey }) {
  const [result, setResult] = useState<TestResult | "testing" | null>(null);

  async function run() {
    setResult("testing");
    try {
      setResult(llm.provider === "ollama"
        ? await (await import("@/lib/ollama")).testOllama(llm)
        : await (await fetch("/api/test", { method: "POST", headers: keyHeaders() })).json());
    } catch {
      setResult({ ok: false, text: "우리 서버에 연결하지 못했습니다. 인터넷 연결을 확인하세요." });
    }
  }

  return (
    <>
      <button type="button" className="quiet" onClick={run} disabled={result === "testing"}>{result === "testing" ? "테스트 중…" : "연결 테스트"}</button>
      {result && result !== "testing" && (
        <p className={`testresult ${!result.ok ? "bad" : result.slow ? "slow" : "good"}`} role="status">
          <b>{!result.ok ? "❌ 안 됩니다." : result.slow ? "🐢 되지만 느립니다." : "✅ 됩니다."}</b> {result.text}
        </p>
      )}
    </>
  );
}
