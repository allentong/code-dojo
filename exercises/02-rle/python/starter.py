def encode(s: str) -> str:
    """Replace each run of the same character with the run's length followed
    by the character: "aaabccdddd" -> "3a1b2c4d"."""
    raise NotImplementedError("TODO: implement encode")


def decode(s: str) -> str:
    """Reverse `encode`: "3a1b2c4d" -> "aaabccdddd". The input is always valid."""
    raise NotImplementedError("TODO: implement decode")
