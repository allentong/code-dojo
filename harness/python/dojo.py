"""Test helpers for Python exercises.

The server copies this file next to your solution.py and the exercise's tests.py.
"""

import reprlib
import sys
import time
import traceback
from typing import Any, Callable, TypeVar

T = TypeVar("T")

# Interview-sized recursion (a 3,000-deep tree) should work; a 360,000-deep
# flood fill still won't, which is the point of those tests.
sys.setrecursionlimit(10_000)

_tests: list[tuple[str, Callable[[], None]]] = []

_repr = reprlib.Repr()
_repr.maxlist = _repr.maxtuple = _repr.maxset = _repr.maxdict = 20
_repr.maxstring = _repr.maxother = 200
_repr.maxlevel = 6


class Failure(AssertionError):
    pass


def test(name: str, body: Callable[[], None]) -> None:
    _tests.append((name, body))


def _same(actual: Any, expected: Any) -> bool:
    # True == 1 in Python; a function that should return a bool must return one.
    if isinstance(expected, bool) != isinstance(actual, bool):
        return False
    if isinstance(expected, (list, tuple)) and isinstance(actual, (list, tuple)):
        return (
            type(actual) is type(expected)
            and len(actual) == len(expected)
            and all(_same(a, e) for a, e in zip(actual, expected))
        )
    return bool(actual == expected)


def eq(actual: Any, expected: Any, label: str | None = None) -> None:
    """Equality that also tells lists from tuples and bools from ints."""
    if not _same(actual, expected):
        prefix = f"{label}: " if label else ""
        raise Failure(f"{prefix}expected {_repr.repr(expected)}, got {_repr.repr(actual)}")


def check(condition: bool, message: str) -> None:
    if not condition:
        raise Failure(message)


def within(ms: int, what: str, body: Callable[[], T]) -> T:
    """Runs `body` and fails unless it finishes within `ms` milliseconds."""
    start = time.perf_counter()
    result = body()
    took = round((time.perf_counter() - start) * 1000)
    if took > ms:
        raise Failure(f"{what} took {took} ms; the limit is {ms} ms")
    return result


def expect_raises(kind: type[BaseException], body: Callable[[], Any]) -> BaseException:
    """Fails unless `body` raises `kind` (or a subclass). Returns the exception."""
    try:
        result = body()
    except kind as err:
        return err
    raise Failure(f"expected {kind.__name__} to be raised, but it returned {_repr.repr(result)}")


def run_tests() -> None:
    _emit("PLAN", str(len(_tests)))
    for name, body in _tests:
        _emit("START", name)
        try:
            body()
            _emit("PASS", name)
        except Failure as err:
            _emit("FAIL", name, str(err))
        except RecursionError as err:
            _emit("FAIL", name, f"threw RecursionError: {err}{_where(err)}. Use an explicit stack or queue.")
        except Exception as err:
            _emit("FAIL", name, f"threw {type(err).__name__}: {err}{_where(err)}")
    _emit("DONE")


def _where(err: BaseException) -> str:
    """The innermost line of solution.py in the traceback, as ' (solution.py:12)'."""
    frames = [f for f in traceback.extract_tb(err.__traceback__) if f.filename.endswith("solution.py")]
    return f" (solution.py:{frames[-1].lineno})" if frames else ""


def _escape(s: str) -> str:
    return s.replace("\\", "\\\\").replace("\t", "\\t").replace("\r", "\\r").replace("\n", "\\n")


def _emit(*parts: str) -> None:
    sys.stdout.write("\t".join(["@@DOJO", *map(_escape, parts)]) + "\n")
    sys.stdout.flush()
