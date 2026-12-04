def edit_distance(a: str, b: str) -> int:
    """The Levenshtein distance between `a` and `b`: the fewest single-character
    inserts, deletes and substitutions that turn `a` into `b`."""
    raise NotImplementedError("TODO: implement edit_distance")


def diff_lines(a: list[str], b: list[str]) -> list[str]:
    """A line diff of `a` and `b`. Each output line is "  " (kept), "- " (only
    in `a`) or "+ " (only in `b`) followed by the line. The README gives the
    exact walk."""
    raise NotImplementedError("TODO: implement diff_lines")
