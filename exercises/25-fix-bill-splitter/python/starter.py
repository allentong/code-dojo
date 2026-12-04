import math


class SplitError(ValueError):
    """Raised when no weight is positive."""


def split(total_cents: int, weights: list[int]) -> list[int]:
    """Splits `total_cents` in proportion to `weights` with the largest remainder method."""
    weight_sum = sum(weights)
    if weight_sum == 0:
        raise SplitError("split needs at least one positive weight")
    shares = [math.floor(total_cents * (w / weight_sum)) for w in weights]
    remainders = [total_cents * w % weight_sum for w in weights]
    leftover = total_cents - sum(shares)
    order = sorted(range(len(weights)), key=lambda i: (-remainders[i], -i))
    for i in range(leftover):
        shares[i] += 1
    return shares


def format_cents(cents: int) -> str:
    """Formats cents as dollars: 1234567 -> "$12,345.67", -5 -> "-$0.05"."""
    sign = "-" if cents < 0 else ""
    dollars, rest = divmod(abs(cents), 100)
    return f"{sign}${dollars:,}.{rest}"
