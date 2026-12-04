from enum import Enum


class ErrorKind(Enum):
    MISSING_EQUALS = "missing-equals"
    EMPTY_KEY = "empty-key"
    DUPLICATE_KEY = "duplicate-key"


class ConfigError(ValueError):
    """The first problem found in a config text. `line` is 1-based. `key` is
    set for DUPLICATE_KEY and None otherwise. The tests use this class; keep
    its shape."""

    def __init__(self, kind: ErrorKind, line: int, key: str | None = None) -> None:
        super().__init__(kind, line, key)
        self.kind = kind
        self.line = line
        self.key = key

    def __str__(self) -> str:
        """The message, for example "line 3: missing '='", "line 2: empty key"
        or "line 5: duplicate key 'port'"."""
        raise NotImplementedError("TODO: implement ConfigError.__str__")


def parse_config(text: str) -> dict[str, str]:
    """Parse `key = value` lines into a dict in file order. Raise a ConfigError
    for the first broken line."""
    raise NotImplementedError("TODO: implement parse_config")
