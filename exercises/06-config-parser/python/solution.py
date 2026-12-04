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
        if self.kind is ErrorKind.MISSING_EQUALS:
            problem = "missing '='"
        elif self.kind is ErrorKind.EMPTY_KEY:
            problem = "empty key"
        else:
            problem = f"duplicate key '{self.key}'"
        return f"line {self.line}: {problem}"


def parse_config(text: str) -> dict[str, str]:
    """Parse `key = value` lines into a dict in file order. Raise a ConfigError
    for the first broken line."""
    config: dict[str, str] = {}
    for line, raw in enumerate(text.split("\n"), start=1):
        content = raw.strip()
        if not content or content.startswith("#"):
            continue
        key, equals, value = content.partition("=")
        if not equals:
            raise ConfigError(ErrorKind.MISSING_EQUALS, line)
        key = key.strip()
        if not key:
            raise ConfigError(ErrorKind.EMPTY_KEY, line)
        if key in config:
            raise ConfigError(ErrorKind.DUPLICATE_KEY, line, key)
        config[key] = value.strip()
    return config
