"""MCP 서버가 켜지고 도구가 답하는지 본다 (LLM과 Kiro 없이).  labs 폴더에서  uv run python examples/08_factory_mcp/check_server.py"""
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
        out = await client.call_tool("get_top_equipment", {"day": "2025-03-12", "n": 3})
        print("[오류]" if out.is_error else "[OK]", "3월 12일에 전기를 많이 쓴 설비:", out.structured_content or out.content)


asyncio.run(main())
