"""MCP 서버가 켜지고 검색이 되는지 본다 (LLM과 Kiro 없이).  labs 폴더에서  uv run python examples/09_web_search/check_server.py"""
import asyncio
import sys
from pathlib import Path

from mcp import Client, StdioServerParameters
from mcp.client.stdio import stdio_client

SERVER = StdioServerParameters(command=sys.executable, args=[str(Path(__file__).with_name("server.py"))])


async def main():
    async with Client(stdio_client(SERVER)) as client:
        names = [t.name for t in (await client.list_tools()).tools]
        print(f"[OK] 도구 {len(names)}개: {', '.join(names)}")
        out = await client.call_tool("internet_search", {"query": "제조업 예지보전 사례", "n": 2})
        text = " ".join(getattr(c, "text", "") for c in out.content)
        print("[오류]" if out.is_error else "[OK]", "검색 결과:", text[:160].replace("\n", " "))


asyncio.run(main())
