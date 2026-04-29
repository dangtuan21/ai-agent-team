"""Live agent status table displayed in the terminal using rich."""
import time
from enum import Enum
from rich.console import Console
from rich.table import Table
from rich.live import Live
from rich.text import Text

console = Console()


class Status(str, Enum):
    PENDING  = "pending"
    RUNNING  = "running"
    DONE     = "done"
    TIMEOUT  = "timeout"
    ERROR    = "error"


_STATUS_STYLE = {
    Status.PENDING:  ("⏳ pending",  "dim"),
    Status.RUNNING:  ("⚙  running",  "bold yellow"),
    Status.DONE:     ("✓  done",     "bold green"),
    Status.TIMEOUT:  ("⏰ timeout",  "bold red"),
    Status.ERROR:    ("✗  error",    "bold red"),
}

_AGENT_LABELS = {
    "market_data":  "Market Data",
    "technical":    "Technical  ",
    "fundamental":  "Fundamental",
    "sentiment":    "Sentiment  ",
    "risk":         "Risk       ",
}


class AgentStatusTracker:
    def __init__(self, agent_names: list[str]):
        self._names   = agent_names
        self._status  = {n: Status.PENDING  for n in agent_names}
        self._detail  = {n: ""              for n in agent_names}
        self._started = {n: None           for n in agent_names}
        self._elapsed = {n: None           for n in agent_names}
        self._start   = time.monotonic()
        self._live    = Live(self._build_table(), console=console,
                             refresh_per_second=4, transient=False)

    # ── public API ────────────────────────────────────────────────────────────

    def start(self):
        self._live.start()

    def stop(self):
        self._live.update(self._build_table())
        self._live.stop()

    def mark_running(self, name: str):
        self._status[name]  = Status.RUNNING
        self._started[name] = time.monotonic()
        self._refresh()

    def mark_done(self, name: str, detail: str = ""):
        self._status[name]  = Status.DONE
        self._elapsed[name] = self._since(name)
        self._detail[name]  = detail
        self._refresh()

    def mark_timeout(self, name: str, seconds: float):
        self._status[name]  = Status.TIMEOUT
        self._elapsed[name] = self._since(name)
        self._detail[name]  = f"cancelled after {seconds:.0f}s"
        self._refresh()

    def mark_error(self, name: str, error: str):
        self._status[name]  = Status.ERROR
        self._elapsed[name] = self._since(name)
        self._detail[name]  = str(error)[:60]
        self._refresh()

    # ── internals ─────────────────────────────────────────────────────────────

    def _since(self, name: str) -> float:
        if self._started[name] is None:
            return 0.0
        return round(time.monotonic() - self._started[name], 1)

    def _refresh(self):
        self._live.update(self._build_table())

    def _build_table(self) -> Table:
        elapsed_total = round(time.monotonic() - self._start, 1)
        table = Table(
            title=f"[bold cyan]Agent Team Status[/bold cyan]  [dim]{elapsed_total}s elapsed[/dim]",
            show_header=True,
            header_style="bold white",
            border_style="bright_black",
            min_width=60,
        )
        table.add_column("Agent",   style="cyan",  width=14)
        table.add_column("Status",  width=14)
        table.add_column("Time",    justify="right", width=7)
        table.add_column("Detail",  style="dim")

        for name in self._names:
            st = self._status[name]
            label, style = _STATUS_STYLE[st]
            elapsed = (
                f"{self._elapsed[name]}s" if self._elapsed[name] is not None
                else f"{self._since(name)}s" if self._started[name] else "—"
            )
            table.add_row(
                _AGENT_LABELS.get(name, name),
                Text(label, style=style),
                elapsed,
                self._detail[name],
            )
        return table
