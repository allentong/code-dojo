import heapq
from typing import NamedTuple


class Road(NamedTuple):
    """A one-way road from `from_` to `to`. Costs are never negative."""

    from_: int
    to: int
    cost: int


def cheapest_from(n: int, roads: list[Road], start: int) -> list[int]:
    """The cheapest total cost from `start` to every node 0..n-1: 0 for
    `start`, -1 for nodes no route reaches."""
    cost, _ = _dijkstra(n, roads, start)
    return cost


def cheapest_path(n: int, roads: list[Road], start: int, goal: int) -> list[int] | None:
    """One cheapest route from `start` to `goal` as the list of nodes visited,
    `[start]` when they are equal, or None when no route reaches `goal`."""
    cost, prev = _dijkstra(n, roads, start)
    if cost[goal] == -1:
        return None
    path = [goal]
    while path[-1] != start:
        path.append(prev[path[-1]])
    path.reverse()
    return path


def _dijkstra(n: int, roads: list[Road], start: int) -> tuple[list[int], list[int]]:
    """cost[v] is the cheapest total from start to v (-1 if unreachable), and
    prev[v] is the node before v on one cheapest route."""
    outgoing: list[list[tuple[int, int]]] = [[] for _ in range(n)]
    for from_, to, step in roads:
        outgoing[from_].append((to, step))

    cost = [-1] * n
    prev = [-1] * n
    cost[start] = 0
    queue = [(0, start)]
    while queue:
        total, node = heapq.heappop(queue)
        # A node can sit in the queue several times; only its cheapest entry counts.
        if total > cost[node]:
            continue
        for nxt, step in outgoing[node]:
            candidate = total + step
            if cost[nxt] == -1 or candidate < cost[nxt]:
                cost[nxt] = candidate
                prev[nxt] = node
                heapq.heappush(queue, (candidate, nxt))
    return cost, prev
