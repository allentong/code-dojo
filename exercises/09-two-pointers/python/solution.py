def reconcile(a: list[int], b: list[int]) -> tuple[list[int], list[int]]:
    """`a` and `b` are sorted ascending without duplicates. Returns
    `(only_in_a, only_in_b)`: the ids missing from the other list, both ascending."""
    only_in_a: list[int] = []
    only_in_b: list[int] = []
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] == b[j]:
            i += 1
            j += 1
        elif a[i] < b[j]:
            # b has passed a[i] without seeing it, so b doesn't have it.
            only_in_a.append(a[i])
            i += 1
        else:
            only_in_b.append(b[j])
            j += 1
    # At most one list has anything left, and none of it has a match.
    only_in_a.extend(a[i:])
    only_in_b.extend(b[j:])
    return only_in_a, only_in_b


def count_pairs_at_most(amounts: list[int], limit: int) -> int:
    """`amounts` is sorted ascending and may repeat or be negative. Counts the
    index pairs i < j with amounts[i] + amounts[j] <= limit."""
    count = 0
    lo, hi = 0, len(amounts) - 1
    while lo < hi:
        if amounts[lo] + amounts[hi] <= limit:
            # amounts[lo] also fits with every index between lo and hi.
            count += hi - lo
            lo += 1
        else:
            # amounts[hi] is too big even for the smallest amount left.
            hi -= 1
    return count
