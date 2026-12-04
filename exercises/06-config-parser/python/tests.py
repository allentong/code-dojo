from dojo import check, eq, expect_raises, run_tests, test
from solution import ConfigError, ErrorKind, parse_config


def first_error(text: str) -> tuple[ErrorKind, int, str | None]:
    """Parses `text`, expects a ConfigError and returns its (kind, line, key)."""
    err = expect_raises(ConfigError, lambda: parse_config(text))
    assert isinstance(err, ConfigError)
    return (err.kind, err.line, err.key)


def error_messages() -> None:
    eq(str(ConfigError(ErrorKind.MISSING_EQUALS, 3)), "line 3: missing '='")
    eq(str(ConfigError(ErrorKind.EMPTY_KEY, 2)), "line 2: empty key")
    eq(str(ConfigError(ErrorKind.DUPLICATE_KEY, 5, "port")), "line 5: duplicate key 'port'")


def caught_as_value_error() -> None:
    eq(len(parse_config("host = example.com\nport = 8080")), 2)
    # Code that only knows about ValueError still catches it and gets the message.
    err = expect_raises(ValueError, lambda: parse_config("a=1\nb"))
    check(isinstance(err, ConfigError), f"expected a ConfigError, got {type(err).__name__}")
    eq(str(err), "line 2: missing '='")


def keys_in_file_order() -> None:
    config = parse_config("zone = b\nhost = example.com\nport = 8080")
    eq(config["port"], "8080")
    eq(list(config), ["zone", "host", "port"], "keys in file order")


test("empty input gives an empty map", lambda: eq(parse_config(""), {}))
test("one pair per line", lambda: eq(parse_config("a=1\nb=2"), {"a": "1", "b": "2"}))
test("keys and values are trimmed", lambda: eq(parse_config("  host =  example.com  "), {"host": "example.com"}))
test("comments and blank lines are skipped", lambda: eq(parse_config("# c\n\n   # indented\nx = 1\n"), {"x": "1"}))
test(
    "the value keeps later '=' signs",
    lambda: eq(parse_config("url = http://x.test/?a=b"), {"url": "http://x.test/?a=b"}),
)
test("an empty value is allowed", lambda: eq(parse_config("empty ="), {"empty": ""}))
test("CRLF line endings", lambda: eq(parse_config("a=1\r\nb=2\r\n"), {"a": "1", "b": "2"}))
test(
    "missing '=' reports its line",
    lambda: eq(first_error("a=1\n\njust text"), (ErrorKind.MISSING_EQUALS, 3, None)),
)
test("empty key reports its line", lambda: eq(first_error("a=1\n = 2"), (ErrorKind.EMPTY_KEY, 2, None)))
test(
    "duplicate key reports its line and the key",
    lambda: eq(first_error("port=1\nhost=x\nport=2"), (ErrorKind.DUPLICATE_KEY, 3, "port")),
)
test("the first error wins", lambda: eq(first_error("oops\n=1\na=1\na=2"), (ErrorKind.MISSING_EQUALS, 1, None)))
test("error messages", error_messages)
test("keys keep their file order", keys_in_file_order)
test("callers can catch it as a ValueError", caught_as_value_error)

run_tests()
