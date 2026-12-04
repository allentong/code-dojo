class Autocomplete:
    """Stores scored words and suggests the best completions for a prefix."""

    def __init__(self) -> None:
        """Creates an empty autocomplete."""
        raise NotImplementedError("TODO: implement __init__")

    def add(self, word: str, score: int) -> None:
        """Stores `word` (lowercase a to z, non-empty). Adding a stored word
        replaces its score."""
        raise NotImplementedError("TODO: implement add")

    def remove(self, word: str) -> bool:
        """Deletes `word`. Returns False if it isn't stored."""
        raise NotImplementedError("TODO: implement remove")

    def count_prefix(self, prefix: str) -> int:
        """How many stored words start with `prefix`. The empty prefix counts
        every word."""
        raise NotImplementedError("TODO: implement count_prefix")

    def complete(self, prefix: str, k: int) -> list[str]:
        """Up to `k` stored words starting with `prefix`: highest score first,
        ties alphabetical."""
        raise NotImplementedError("TODO: implement complete")
