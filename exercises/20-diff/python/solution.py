def edit_distance(a: str, b: str) -> int:
    """The Levenshtein distance between `a` and `b`: the fewest single-character
    inserts, deletes and substitutions that turn `a` into `b`."""
    # prev[j] is the distance between the first i - 1 characters of a and the
    # first j characters of b; cur is the same for the first i characters of a.
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, start=1):
        cur = [i]
        for j, y in enumerate(b, start=1):
            cost = 0 if x == y else 1
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost))
        prev = cur
    return prev[-1]


def diff_lines(a: list[str], b: list[str]) -> list[str]:
    """A line diff of `a` and `b`. Each output line is "  " (kept), "- " (only
    in `a`) or "+ " (only in `b`) followed by the line. The README gives the
    exact walk."""
    n, m = len(a), len(b)
    # lcs[i][j] is the length of the longest common subsequence of a[i:] and b[j:].
    lcs = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            if a[i] == b[j]:
                lcs[i][j] = lcs[i + 1][j + 1] + 1
            else:
                lcs[i][j] = max(lcs[i + 1][j], lcs[i][j + 1])

    out: list[str] = []
    i = j = 0
    while i < n and j < m:
        if a[i] == b[j]:
            out.append(f"  {a[i]}")
            i += 1
            j += 1
        elif lcs[i + 1][j] >= lcs[i][j + 1]:
            out.append(f"- {a[i]}")
            i += 1
        else:
            out.append(f"+ {b[j]}")
            j += 1
    out.extend(f"- {line}" for line in a[i:])
    out.extend(f"+ {line}" for line in b[j:])
    return out
