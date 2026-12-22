// 첫 화면: 화면 계층(이 파일과 components/) → API 계층(app/api/) → 데이터 계층(Postgres, Lambda, LLM)
import Link from "next/link";
import Dashboard from "./components/Dashboard";

export default function Home() {
  return (
    <main>
      <header className="top">
        <h1>공장 에너지 대시보드</h1>
        <Link href="/check">배포 검사</Link>
      </header>
      <Dashboard />
    </main>
  );
}
