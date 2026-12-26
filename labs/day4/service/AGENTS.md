<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## 이 템플릿의 규칙 (공장 에너지 대시보드)

Kiro 같은 AI 도구가 이 폴더의 코드를 고칠 때 지킬 것입니다.

- 설명과 주석은 한국어로 씁니다.
- DB 주소는 서버 코드(`src/lib/`, `src/app/api/`)에서만 `process.env`로 읽습니다. 환경변수 이름에 `NEXT_PUBLIC_`을 붙이지 않습니다.
- LLM 키(Gemini·Upstage)는 쓰는 사람이 화면(`KeyPanel.tsx`)에서 넣고 그 브라우저의 `localStorage`에만 저장합니다. 코드, `.env.local`, Vercel 환경변수, DB, 로그에 적거나 저장하지 않습니다. 서버는 요청 헤더로 받은 키를 그 요청에만 씁니다(`src/lib/llm.ts`).
- LLM이 SQL을 만들거나 실행하게 하지 않습니다. DB는 `src/lib/power.ts`처럼 자리표시자(`$1`)를 쓰는 정해진 조회 함수로만 읽습니다. 챗봇이 새 데이터를 봐야 하면 `power.ts`에 조회 함수를, `src/lib/chatTools.ts`에 표 만드는 함수를, `src/lib/agent.ts`의 `Readers`와 `chatTools`에 도구를, `src/lib/ollama.ts`의 `read`에 한 줄을, `Answer.tsx`의 `TOOL_NAMES`에 화면 이름을 더합니다. 도구는 받은 날짜를 확인하고 집계 결과만 돌려줍니다.
- 예측을 여러 건 할 때는 예측 서버를 여러 번 부르지 않고 `{"instances": [...]}` 한 번으로 보냅니다(동시에 여러 번 부르면 내 노트북의 예측 서버가 요청마다 새로 켜지느라 느려지고 실패합니다).
- 예측 서버는 내 노트북의 가짜 AWS(Floci) 안에 있습니다. `PREDICT_URL`은 `.env.local`에만 두고 Vercel 환경변수에는 넣지 않습니다. 배포한 사이트(Vercel)에서는 `/api/predict`가 오류가 아니라 안내(`notice`)를 돌려주고, `/api/check`는 예측에 걸린 검사를 건너뜁니다(`src/lib/predictUrl.ts`의 `predictOnlyOnLaptop`). 이 동작을 오류로 보고 고치지 않습니다.
- 원본 데이터는 화면과 API로 내보내지 않고 집계 결과만 보여 줍니다.
- 고친 뒤 `npm run lint`와 `npm run build`가 통과하는지 확인합니다.

## 파일 경로 (꼭 지킨다)

- 파일을 만들거나 고치는 도구에는 **열린 폴더를 기준으로 한 상대 경로**만 쓴다. 예: `.kiro/specs/기능이름/requirements.md`
- `/home/...` 처럼 `/` 로 시작하는 경로를 파일 도구에 넣지 않는다. Windows의 Kiro에서는 폴더 안에 `home/...` 폴더가 새로 생겨 엉뚱한 곳에 저장된다. 터미널 명령의 `pwd` 결과도 파일 도구에 옮겨 쓰지 않는다.
