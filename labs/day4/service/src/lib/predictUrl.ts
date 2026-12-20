// 예측 서버(Lambda) 주소. .env.local / Vercel 환경변수의 PREDICT_URL 을 읽는다.
// Floci 함수 URL(http://<id>.lambda-url.<리전>.localhost:4566/)은 macOS 에서만 주소가 풀리고
// Windows(WSL)·Linux 에서는 ENOTFOUND 가 난다. 같은 함수를 부르는 경로 방식(http://localhost:4566/lambda-url/<id>/)으로 바꿔 쓴다.
export function getPredictUrl(): string {
  const raw = (process.env.PREDICT_URL ?? "").trim();
  const m = raw.match(/^https?:\/\/([^./]+)\.lambda-url\.[^./]+\.localhost(:\d+)?\/?$/);
  return m ? `http://localhost${m[2] ?? ":4566"}/lambda-url/${m[1]}/` : raw;
}
