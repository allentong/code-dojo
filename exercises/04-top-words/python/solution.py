import re
from collections import Counter

WORD = re.compile(r"[A-Za-z]+")


def top_words(text: str, k: int) -> list[tuple[str, int]]:
    """Return the k most frequent words in `text` as (word, count) pairs.
    A word is a run of ASCII letters, compared case-insensitively and returned
    in lowercase. Order by count (highest first), then alphabetically."""
    counts = Counter(word.lower() for word in WORD.findall(text))
    # most_common breaks ties by first appearance, so sort explicitly instead.
    ranked = sorted(counts.items(), key=lambda pair: (-pair[1], pair[0]))
    return ranked[:k]
