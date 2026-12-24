"""예제 8. 우리 공장 MCP 서버: AI 도구(Kiro 등)가 공장 전력 데이터를 물어볼 수 있게 꽂아 주는 프로그램

노트북 3-4에서 에이전트에게 준 도구를 MCP라는 공통 규격으로 내놓는다. 그러면 Kiro 채팅이 그 도구를 스스로 골라 쓴다.
등록하는 법은 README.md. 이 파일을 직접 실행하면 아무 말 없이 기다리는 것이 정상이다(끄기: Ctrl + C).
"""
import sys
from pathlib import Path

LABS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(LABS))
sys.path.insert(0, str(LABS / "examples" / "07_agent_team"))

from mcp.server import MCPServer  # noqa: E402

import team_tools as T  # noqa: E402
from common import agents as A  # noqa: E402

mcp = MCPServer("factory-energy", instructions="수업용 공장 전력 데이터(설비 13대). " + A.DATE_HINT)


@mcp.tool()
def list_equipment() -> list[str]:
    """설비 이름 목록. 설비 이름이 확실하지 않으면 먼저 부른다."""
    return A.equipment_names()


# 함수의 이름, 입력 칸, 설명(docstring)이 그대로 AI에게 보이는 사용 설명서가 된다
for tool in (A.get_usage, A.get_top_equipment, A.compare_last_week, A.find_anomalies, A.get_power_factor, A.get_trend,
             T.month_summary, T.shift_saving, T.production_schedule, T.read_docs):
    mcp.tool()(tool)

if __name__ == "__main__":
    mcp.run()   # 표준 입출력(stdio)으로 이야기한다. 그래서 이 파일에서는 print를 쓰지 않는다
