class CycleError(ValueError):
    """Every task that could not be scheduled because of a cycle, sorted."""

    def __init__(self, blocked: list[str]) -> None:
        super().__init__(f"cycle among: {', '.join(blocked)}")
        self.blocked = blocked


def build_order(tasks: list[str], deps: list[tuple[str, str]]) -> list[str]:
    """Order `tasks` so that for every (a, b) in `deps`, a comes before b.
    Whenever several tasks are ready, take the alphabetically smallest. If a
    cycle makes some tasks impossible, raise CycleError with all of them."""
    raise NotImplementedError("TODO: implement build_order")
