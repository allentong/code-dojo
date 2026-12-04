import heapq


class CycleError(ValueError):
    """Every task that could not be scheduled because of a cycle, sorted."""

    def __init__(self, blocked: list[str]) -> None:
        super().__init__(f"cycle among: {', '.join(blocked)}")
        self.blocked = blocked


def build_order(tasks: list[str], deps: list[tuple[str, str]]) -> list[str]:
    """Order `tasks` so that for every (a, b) in `deps`, a comes before b.
    Whenever several tasks are ready, take the alphabetically smallest. If a
    cycle makes some tasks impossible, raise CycleError with all of them."""
    dependents: dict[str, list[str]] = {task: [] for task in tasks}
    unmet = dict.fromkeys(tasks, 0)
    # A repeated dependency is counted twice and released twice, so it needs no special case.
    for before, after in deps:
        dependents[before].append(after)
        unmet[after] += 1

    ready = [task for task in tasks if unmet[task] == 0]
    heapq.heapify(ready)
    order: list[str] = []
    while ready:
        task = heapq.heappop(ready)
        order.append(task)
        for after in dependents[task]:
            unmet[after] -= 1
            if unmet[after] == 0:
                heapq.heappush(ready, after)

    if len(order) < len(tasks):
        raise CycleError(sorted(task for task in tasks if unmet[task] > 0))
    return order
