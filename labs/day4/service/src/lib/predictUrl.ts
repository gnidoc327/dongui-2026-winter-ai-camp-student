// 예측 서버(Lambda 방식) 주소. .env.local 의 PREDICT_URL 을 읽는다.
// 예측 서버는 내 노트북의 가짜 AWS(Floci) 안에 있다. 그래서 PREDICT_URL 은 Vercel 환경변수에 넣지 않는다.
// Floci 함수 URL(http://<id>.lambda-url.<리전>.localhost:4566/)은 macOS 에서만 주소가 풀리고
// Windows(WSL)·Linux 에서는 ENOTFOUND 가 난다. 같은 함수를 부르는 경로 방식(http://localhost:4566/lambda-url/<id>/)으로 바꿔 쓴다.
export function getPredictUrl(): string {
  const raw = (process.env.PREDICT_URL ?? "").trim().replace(/^PREDICT_URL=/, ""); // 줄째로 붙여 넣어 이름이 두 번 들어가도 되게
  const m = raw.match(/^https?:\/\/([^./]+)\.lambda-url\.[^./]+\.localhost(:\d+)?\/?$/);
  return m ? `http://localhost${m[2] ?? ":4566"}/lambda-url/${m[1]}/` : raw;
}

// 내 노트북 안을 가리키는 주소인지 (localhost, 127.0.0.1, Docker 안에서 부르는 이름 floci)
export const isLocalUrl = (u: string) => /localhost|127\.0\.0\.1|floci/.test(u);

// 배포한 사이트(Vercel)라서 예측 서버를 부를 수 없는지.
// Vercel 은 인터넷에 있어서 내 노트북(localhost)이 보이지 않는다. PREDICT_URL 이 없거나 내 노트북 주소면 true.
// 예측 서버를 인터넷에 따로 올리고 그 주소를 Vercel 환경변수에 넣었다면 false 가 되어, 배포한 사이트에서도 예측한다.
export function predictOnlyOnLaptop(): boolean {
  const url = getPredictUrl();
  return !!process.env.VERCEL && (!url || isLocalUrl(url));
}
