from __future__ import annotations


class _TrieNode:
    __slots__ = ("children", "score", "count")

    def __init__(self) -> None:
        self.children: dict[str, _TrieNode] = {}
        # The score of the stored word that ends here, or None.
        self.score: int | None = None
        # How many stored words pass through or end at this node.
        self.count = 0


class Autocomplete:
    """Stores scored words and suggests the best completions for a prefix."""

    def __init__(self) -> None:
        self._root = _TrieNode()

    def _find(self, prefix: str) -> _TrieNode | None:
        """The node for `prefix`, or None if no stored word starts with it."""
        node = self._root
        for ch in prefix:
            child = node.children.get(ch)
            if child is None:
                return None
            node = child
        return node

    def add(self, word: str, score: int) -> None:
        end = self._find(word)
        bump = 0 if end is not None and end.score is not None else 1
        node = self._root
        node.count += bump
        for ch in word:
            child = node.children.get(ch)
            if child is None:
                child = node.children[ch] = _TrieNode()
            node = child
            node.count += bump
        node.score = score

    def remove(self, word: str) -> bool:
        end = self._find(word)
        if end is None or end.score is None:
            return False
        node = self._root
        node.count -= 1
        for ch in word:
            child = node.children[ch]
            child.count -= 1
            if child.count == 0:
                # No other word uses this branch, so drop all of it.
                del node.children[ch]
                return True
            node = child
        node.score = None
        return True

    def count_prefix(self, prefix: str) -> int:
        node = self._find(prefix)
        return 0 if node is None else node.count

    def complete(self, prefix: str, k: int) -> list[str]:
        start = self._find(prefix)
        if start is None:
            return []
        # (-score, word) sorts highest score first, then alphabetically.
        found: list[tuple[int, str]] = []

        def collect(node: _TrieNode, word: str) -> None:
            if node.score is not None:
                found.append((-node.score, word))
            for ch, child in node.children.items():
                collect(child, word + ch)

        collect(start, prefix)
        found.sort()
        return [word for _, word in found[:k]]
