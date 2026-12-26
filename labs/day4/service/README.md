# 공장 에너지 대시보드 (4일차 3계층 서비스 템플릿)

사용법은 실습 저장소의 `labs/day4/README.md`를 보세요 (이 폴더를 `~/my-energy-service`로 복사한 뒤에도 원래 저장소에 있습니다).

| 폴더 | 계층 | 내용 |
|---|---|---|
| `src/app/page.tsx`, `src/app/components/` | 화면 | 대시보드, 예측, 챗봇 |
| `src/app/api/` | API | `/api/usage`, `/api/period`(데이터가 있는 기간), `/api/predict`, `/api/chat`, `/api/tools`(브라우저에서 도는 챗봇의 도구), `/api/check`(배포 검사) |
| `src/app/check/` | 화면 | 배포 검사 화면 (`/check`) |
| `scripts/check.mjs` | 검사 | `npm run check` (로컬) / `npm run check -- https://내-주소.vercel.app` (Vercel) |
| `src/lib/` | 데이터 연결 | PostgreSQL 조회 함수(`power.ts`), 챗봇의 본체(`agent.ts`)와 도구(`chatTools.ts`), 걸린 시간 재기(`times.ts`), 브라우저에서 Ollama 부르기(`ollama.ts`), LLM 고르기(`llm.ts`), 화면에서 넣은 키 보관(`llmKey.ts`), 예측 서버 주소(`predictUrl.ts`) |

`AGENTS.md`는 Kiro 같은 AI 도구에게 "이 Next.js 버전의 문서를 먼저 읽어라"라고 알려 주는 파일입니다.  
지우지 마세요.

배포가 안 될 때는 `/check` 화면이나 `npm run check`로 어느 계층이 문제인지 먼저 봅니다.  
위에서 처음 나온 ❌부터 고칩니다.

배포한 사이트(Vercel)에서는 사용량 그래프와 챗봇만 됩니다.  
예측 서버는 내 노트북 안의 가짜 AWS(Floci)에 있어서 Vercel이 부를 수 없습니다.

- 배포한 사이트의 예측 칸에는 "예측 서버는 내 노트북에서만 동작합니다"라는 안내가 나옵니다.
- 검사에서는 예측에 걸린 네 줄(1-2, 3-1, 3-2, 4-1)이 ⏭️(건너뜀)로 나옵니다.
- 예측은 내 노트북에서 `npm run dev`로 띄운 `http://localhost:3000`에서 봅니다.

챗봇의 LLM 키는 화면의 칸에 넣습니다.  
키는 넣은 브라우저에만 저장되고 GitHub나 Vercel에는 남지 않습니다.
