from itertools import groupby


def encode(s: str) -> str:
    """Replace each run of the same character with the run's length followed
    by the character: "aaabccdddd" -> "3a1b2c4d"."""
    return "".join(f"{len(list(run))}{ch}" for ch, run in groupby(s))


def decode(s: str) -> str:
    """Reverse `encode`: "3a1b2c4d" -> "aaabccdddd". The input is always valid."""
    parts: list[str] = []
    count = 0
    for ch in s:
        if ch.isdigit():
            count = count * 10 + int(ch)
        else:
            parts.append(ch * count)
            count = 0
    return "".join(parts)
