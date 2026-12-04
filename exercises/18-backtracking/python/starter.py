def bundles(prices: list[int], budget: int) -> list[list[int]]:
    """Every combination of `prices` (each usable any number of times) that
    costs exactly `budget`. Each bundle is ascending; the list is in
    lexicographic order. Prices are distinct and positive."""
    raise NotImplementedError("TODO: implement bundles")


def orderings(items: list[str]) -> list[list[str]]:
    """Every ordering of the distinct `items`, in lexicographic order (compare
    element by element). Doesn't modify `items`."""
    raise NotImplementedError("TODO: implement orderings")


def split_phrase(text: str, words: list[str]) -> list[str]:
    """Every way to split `text` into words from `words` (each usable any
    number of times), as the words joined by single spaces, sorted."""
    raise NotImplementedError("TODO: implement split_phrase")
