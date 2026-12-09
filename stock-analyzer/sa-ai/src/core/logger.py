"""Shared logging setup. MCP servers must log to stderr (stdout is the MCP protocol wire)."""
import logging
import os
import sys

_FMT = "%(asctime)s [%(levelname)s] %(name)s — %(message)s"
_DATE = "%H:%M:%S"
_FILE_DATE = "%Y-%m-%d %H:%M:%S"  # full date in the log file so the Agent Monitor gets real timestamps

_file_handler: logging.FileHandler | None = None

def _get_file_handler() -> logging.FileHandler | None:
    """Return a shared file handler if LOG_FILE is set, else None."""
    global _file_handler
    if _file_handler is not None:
        return _file_handler
    log_file = os.getenv("LOG_FILE")
    if not log_file:
        return None
    os.makedirs(os.path.dirname(os.path.abspath(log_file)), exist_ok=True)
    _file_handler = logging.FileHandler(log_file, encoding="utf-8")
    _file_handler.setFormatter(logging.Formatter(_FMT, datefmt=_FILE_DATE))
    return _file_handler


def get_logger(name: str) -> logging.Logger:
    logger = logging.getLogger(name)
    if logger.handlers:
        return logger  # already configured

    level_name = os.getenv("LOG_LEVEL", "INFO").upper()
    level = getattr(logging, level_name, logging.INFO)
    logger.setLevel(level)

    stderr_handler = logging.StreamHandler(sys.stderr)
    stderr_handler.setFormatter(logging.Formatter(_FMT, datefmt=_DATE))
    logger.addHandler(stderr_handler)

    file_handler = _get_file_handler()
    if file_handler:
        logger.addHandler(file_handler)

    logger.propagate = False
    return logger
