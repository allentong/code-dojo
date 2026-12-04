def reconcile(a: list[int], b: list[int]) -> tuple[list[int], list[int]]:
    """`a` and `b` are sorted ascending without duplicates. Returns
    `(only_in_a, only_in_b)`: the ids missing from the other list, both ascending."""
    raise NotImplementedError("TODO: implement reconcile")


def count_pairs_at_most(amounts: list[int], limit: int) -> int:
    """`amounts` is sorted ascending and may repeat or be negative. Counts the
    index pairs i < j with amounts[i] + amounts[j] <= limit."""
    raise NotImplementedError("TODO: implement count_pairs_at_most")
