import os
import sys
from pathlib import Path
from mcp import ClientSession
from mcp.client.stdio import stdio_client, StdioServerParameters


class MCPClient:
    """Async context manager that spawns an MCP server subprocess and exposes call_tool."""

    def __init__(self, server_script: str | Path):
        self.server_script = str(server_script)
        self._stdio_ctx = None
        self._session_ctx = None
        self.session: ClientSession | None = None

    async def __aenter__(self) -> "MCPClient":
        # Ensure src/ is on PYTHONPATH for MCP server subprocesses
        src_dir = str(Path(__file__).parent.parent)
        env = {**os.environ}
        existing = env.get("PYTHONPATH", "")
        env["PYTHONPATH"] = f"{src_dir}:{existing}" if existing else src_dir

        params = StdioServerParameters(
            command=sys.executable,
            args=[self.server_script],
            env=env,
        )
        self._stdio_ctx = stdio_client(params)
        read, write = await self._stdio_ctx.__aenter__()

        self._session_ctx = ClientSession(read, write)
        self.session = await self._session_ctx.__aenter__()
        await self.session.initialize()
        return self

    async def __aexit__(self, *args):
        if self._session_ctx:
            await self._session_ctx.__aexit__(*args)
        if self._stdio_ctx:
            await self._stdio_ctx.__aexit__(*args)

    async def call_tool(self, tool_name: str, arguments: dict) -> str:
        result = await self.session.call_tool(tool_name, arguments)
        if result.content:
            return result.content[0].text
        return ""

    async def list_tools(self) -> list:
        result = await self.session.list_tools()
        return result.tools
