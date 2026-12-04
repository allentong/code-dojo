from dojo import check, eq, run_tests, test, within
from solution import diff_lines, edit_distance


def lcg(count: int) -> list[int]:
    """A fixed pseudo-random sequence, the same in every language."""
    out = []
    state = 1
    for _ in range(count):
        state = state * 48271 % 2147483647
        out.append(state)
    return out


def edit_identical() -> None:
    eq(edit_distance("kitten", "kitten"), 0)
    eq(edit_distance("", ""), 0)


def edit_empty() -> None:
    eq(edit_distance("", "abc"), 3)
    eq(edit_distance("abc", ""), 3)


def edit_classic() -> None:
    eq(edit_distance("kitten", "sitting"), 3)
    eq(edit_distance("flaw", "lawn"), 2)
    eq(edit_distance("intention", "execution"), 5)


def edit_symmetric() -> None:
    eq(edit_distance("sunday", "saturday"), 3)
    eq(edit_distance("saturday", "sunday"), 3)


def edit_nothing_in_common() -> None:
    eq(edit_distance("abc", "xyz"), 3)
    eq(edit_distance("ab", "xyz"), 3)


def edit_long() -> None:
    # 1,000 characters each here; the compiled languages use 2,000.
    chars = "".join("abcd"[s % 4] for s in lcg(2000))
    a, b = chars[:1000], chars[1000:]
    distance = within(2000, "edit_distance on 1,000 x 1,000", lambda: edit_distance(a, b))
    eq(distance, 532)


def diff_identical() -> None:
    eq(diff_lines(["a", "b", "c"], ["a", "b", "c"]), ["  a", "  b", "  c"])


def diff_added_or_removed() -> None:
    eq(diff_lines([], ["x", "y"]), ["+ x", "+ y"])
    eq(diff_lines(["x", "y"], []), ["- x", "- y"])


def diff_changed_line() -> None:
    eq(diff_lines(["a", "b", "c"], ["a", "B", "c"]), ["  a", "- b", "+ B", "  c"])
    eq(diff_lines(["x"], ["y"]), ["- x", "+ y"])


def diff_inserted() -> None:
    eq(diff_lines(["a", "d"], ["a", "b", "c", "d"]), ["  a", "+ b", "+ c", "  d"])


def diff_longest_common_part() -> None:
    eq(diff_lines(["a", "b", "c", "d", "e"], ["e", "a", "b", "c", "d"]), ["+ e", "  a", "  b", "  c", "  d", "- e"])
    eq(diff_lines(["e", "a", "b", "c", "d"], ["a", "b", "c", "d", "e"]), ["- e", "  a", "  b", "  c", "  d", "+ e"])


def diff_ties() -> None:
    eq(diff_lines(["a", "b"], ["b", "a"]), ["- a", "  b", "+ a"])
    eq(diff_lines(["x", "x", "y"], ["x", "y", "y"]), ["  x", "- x", "  y", "+ y"])


def diff_exact() -> None:
    eq(diff_lines(["a", "", "b "], ["a", "", "b"]), ["  a", "  ", "- b ", "+ b"])


def diff_config_file() -> None:
    eq(
        diff_lines(
            ["host = example.com", "port = 8080", "debug = false", "workers = 4"],
            ["host = example.com", "port = 9090", "debug = false", "workers = 4", "timeout = 30"],
        ),
        [
            "  host = example.com",
            "- port = 8080",
            "+ port = 9090",
            "  debug = false",
            "  workers = 4",
            "+ timeout = 30",
        ],
    )


def diff_long() -> None:
    lines = [f"item {s % 30}" for s in lcg(2000)]
    a, b = lines[:1000], lines[1000:]
    diff = within(2000, "diff_lines on 1,000 x 1,000", lambda: diff_lines(a, b))
    eq(sum(line.startswith("  ") for line in diff), 303, "kept lines (the LCS length)")
    eq(len(diff), 1697, "diff length")
    eq(diff[:6], ["+ item 19", "+ item 21", "+ item 10", "+ item 4", "+ item 20", "  item 1"], "first six lines")
    check([line[2:] for line in diff if line[0] in "- "] == a, "kept and removed lines don't rebuild a")
    check([line[2:] for line in diff if line[0] in "+ "] == b, "kept and added lines don't rebuild b")


test("edit distance: identical strings", edit_identical)
test("edit distance: to and from the empty string", edit_empty)
test("edit distance: one substitution", lambda: eq(edit_distance("cat", "cut"), 1))
test("edit distance: classic examples", edit_classic)
test("edit distance: is symmetric", edit_symmetric)
test("edit distance: case matters", lambda: eq(edit_distance("Ada", "ada"), 1))
test("edit distance: nothing in common", edit_nothing_in_common)
test("edit distance: two long strings within 2 s", edit_long)
test("diff: both files empty", lambda: eq(diff_lines([], []), []))
test("diff: identical files keep every line", diff_identical)
test("diff: every line added or removed", diff_added_or_removed)
test("diff: one changed line is a removal then an addition", diff_changed_line)
test("diff: lines inserted in the middle", diff_inserted)
test("diff: keeps the longest common part", diff_longest_common_part)
test("diff: ties prefer removing from a", diff_ties)
test("diff: lines are compared exactly", diff_exact)
test("diff: config file", diff_config_file)
test("diff: two 1,000-line files within 2 s", diff_long)

run_tests()
