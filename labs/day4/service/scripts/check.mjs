// 터미널에서 배포 검사: /api/check 를 불러 결과를 보여 준다. 하나라도 ❌ 이면 실패(종료 코드 1).
//   npm run check                                   로컬 (npm run dev 를 켠 상태에서)
//   npm run check -- https://내-주소.vercel.app         Vercel (내 주소는 Vercel 프로젝트 화면의 Domains 에서 복사)
//   npm run check -- --llm                           LLM 까지 (내 노트북의 Ollama). 키로 쓰는 LLM 은 /check 화면의 "LLM까지 검사"로 본다
// Vercel 에서는 예측에 걸린 검사(1-2, 3-1, 3-2, 4-1)가 ⏭️ 로 나온다. 예측 서버는 내 노트북에서만 돌기 때문이다(실패가 아니다).
const args = process.argv.slice(2);
// 주소는 https:// 없이 붙여도 되고(my-app.vercel.app), /check 같은 뒤쪽 경로가 붙어 있어도 된다
const addr = args.find((a) => !a.startsWith("--"));
const base = addr ? new URL(/^https?:\/\//.test(addr) ? addr : `https://${addr}`).origin : "http://localhost:3000";
const llm = args.includes("--llm");
const ICON = { ok: "✅", warn: "⚠️ ", fail: "❌", skip: "⏭️ " };

let res;
try {
  res = await fetch(`${base}/api/check${llm ? "?llm=1" : ""}`, { signal: AbortSignal.timeout(90000) });
} catch (e) {
  console.log(`❌ ${base} 에 연결하지 못했습니다 (${e.cause?.code ?? e.message})`);
  console.log(base.includes("localhost") ? "     → 다른 터미널에서 npm run dev 가 켜져 있는지" : "     → 주소를 확인하세요 (Vercel 프로젝트의 Domains)");
  process.exit(1);
}
if (res.status === 401 || res.status === 403) {
  console.log(`❌ HTTP ${res.status}: Vercel 로그인 화면이 막고 있습니다`);
  console.log("     → 미리보기 주소(...-git-...vercel.app) 대신 Production 주소(Vercel 프로젝트 화면의 Domains 주소)로 검사");
  process.exit(1);
}
if (res.status === 404) {
  if (base.includes("localhost")) {
    console.log(`❌ ${base} 에 다른 프로그램이 켜져 있습니다`);
    console.log("     → npm run dev 를 켠 창의 'Local:' 줄에 나온 주소로 검사: npm run check -- http://localhost:3001");
    process.exit(1);
  }
  console.log("❌ HTTP 404: /api/check 가 없습니다 → 주소가 내 것인지(Domains), 최신 코드를 GitHub 에 올렸는지(git push), Vercel 배포가 끝났는지 확인");
  process.exit(1);
}
const raw = await res.text();
let r;
try {
  r = JSON.parse(raw);
} catch {
  console.log(`❌ HTTP ${res.status}: 검사 결과가 아닌 응답이 왔습니다 (서버가 죽었거나 빌드 오류)`);
  console.log(`     ${raw.replace(/\s+/g, " ").slice(0, 200)}`);
  console.log(base.includes("localhost") ? "     → npm run dev 터미널의 빨간 오류를 확인" : "     → Vercel 프로젝트 → Deployments → 최신 배포의 Logs 확인");
  process.exit(1);
}
console.log(`[검사 대상] ${r.where} · ${base}\n`);
for (const c of r.checks) {
  console.log(`${ICON[c.status]} ${c.id} ${c.layer} · ${c.title} — ${c.detail}`);
  if (c.hint && (c.status === "fail" || c.status === "warn")) console.log(`     → 고치는 법: ${c.hint}`);
}
const s = r.summary;
console.log(`\n✅ ${s.ok}  ⚠️  ${s.warn}  ❌ ${s.fail}  ⏭️  ${s.skip}`);
const first = r.checks.find((c) => c.status === "fail");
if (first) {
  console.log(`처음 ❌ 난 ${first.id} ${first.title} 부터 고치세요.`);
  process.exit(1);
}
console.log(llm ? "모두 통과" : "모두 통과 (LLM 까지 보려면 브라우저의 /check 화면에서 \"LLM까지 검사\")");
