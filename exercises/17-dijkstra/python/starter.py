from typing import NamedTuple


class Road(NamedTuple):
    """A one-way road from `from_` to `to`. Costs are never negative."""

    from_: int
    to: int
    cost: int


def cheapest_from(n: int, roads: list[Road], start: int) -> list[int]:
    """The cheapest total cost from `start` to every node 0..n-1: 0 for
    `start`, -1 for nodes no route reaches."""
    raise NotImplementedError("TODO: implement cheapest_from")


def cheapest_path(n: int, roads: list[Road], start: int, goal: int) -> list[int] | None:
    """One cheapest route from `start` to `goal` as the list of nodes visited,
    `[start]` when they are equal, or None when no route reaches `goal`."""
    raise NotImplementedError("TODO: implement cheapest_path")
