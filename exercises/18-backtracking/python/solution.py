def bundles(prices: list[int], budget: int) -> list[list[int]]:
    """Every combination of `prices` (each usable any number of times) that
    costs exactly `budget`. Each bundle is ascending; the list is in
    lexicographic order. Prices are distinct and positive."""
    ordered = sorted(prices)
    results: list[list[int]] = []
    bundle: list[int] = []

    def extend(first: int, remaining: int) -> None:
        # Only prices from ordered[first:] may follow, so every bundle stays
        # ascending and no combination is built twice.
        if remaining == 0:
            results.append(bundle.copy())
            return
        for i in range(first, len(ordered)):
            if ordered[i] > remaining:
                break  # the rest are dearer still
            bundle.append(ordered[i])
            extend(i, remaining - ordered[i])
            bundle.pop()

    extend(0, budget)
    return results


def orderings(items: list[str]) -> list[list[str]]:
    """Every ordering of the distinct `items`, in lexicographic order (compare
    element by element). Doesn't modify `items`."""
    ordered = sorted(items)
    used = [False] * len(ordered)
    results: list[list[str]] = []
    order: list[str] = []

    def extend() -> None:
        if len(order) == len(ordered):
            results.append(order.copy())
            return
        for i, item in enumerate(ordered):
            if not used[i]:
                used[i] = True
                order.append(item)
                extend()
                order.pop()
                used[i] = False

    extend()
    return results


def split_phrase(text: str, words: list[str]) -> list[str]:
    """Every way to split `text` into words from `words` (each usable any
    number of times), as the words joined by single spaces, sorted."""
    results: list[str] = []
    picked: list[str] = []
    # dead_end[i] is True once text[i:] is known to have no split. Without it,
    # a long text with no answer is explored exponentially many times.
    dead_end = [False] * (len(text) + 1)

    def extend(start: int) -> bool:
        """Adds every split of text[start:] to results; returns whether there was one."""
        if start == len(text):
            results.append(" ".join(picked))
            return True
        if dead_end[start]:
            return False
        found = False
        for word in words:
            if text.startswith(word, start):
                picked.append(word)
                if extend(start + len(word)):
                    found = True
                picked.pop()
        dead_end[start] = not found
        return found

    extend(0)
    return sorted(results)
