from dojo import check, eq, run_tests, test, within
from solution import Road, cheapest_from, cheapest_path


def check_path(roads: list[Road], path: list[int] | None, start: int, goal: int, expected: int) -> None:
    """Fails unless `path` goes from start to goal along existing roads and its
    total, taking the cheapest road for each step, is `expected`. Any cheapest
    route passes."""
    check(path is not None, f"expected a route from {start} to {goal}, got None")
    assert path is not None
    check(len(path) > 0, "the route is empty")
    eq(path[0], start, "first node")
    eq(path[-1], goal, "last node")
    cheapest_road: dict[tuple[int, int], int] = {}
    for from_, to, cost in roads:
        cheapest_road[from_, to] = min(cost, cheapest_road.get((from_, to), cost))
    total = 0
    for i in range(1, len(path)):
        step = (path[i - 1], path[i])
        check(step in cheapest_road, f"step {i} goes from {step[0]} to {step[1]}, but there is no such road")
        total += cheapest_road[step]
    eq(total, expected, "route cost")


EXAMPLE = [
    Road(0, 1, 10),
    Road(0, 2, 1),
    Road(2, 1, 2),
    Road(1, 3, 1),
    Road(2, 3, 7),
]

CITY = [
    Road(0, 1, 7),
    Road(0, 2, 9),
    Road(0, 5, 14),
    Road(1, 2, 10),
    Road(1, 3, 15),
    Road(2, 3, 11),
    Road(2, 5, 2),
    Road(3, 4, 6),
    Road(5, 4, 9),
    Road(4, 6, 1),
    Road(6, 3, 1),
]

BIG_N = 100_000


def big_city() -> list[Road]:
    """A ring road with cheap tolls through every node, listed backwards, plus
    expressways between random nodes with expensive tolls. The numbers come
    from a seeded generator, so every language builds the same map."""
    state = 1

    def next_number() -> int:
        nonlocal state
        state = state * 48271 % 2147483647
        return state

    roads = [Road(i, (i + 1) % BIG_N, next_number() % 10) for i in range(BIG_N - 1, -1, -1)]
    while len(roads) < 400_000:
        from_ = next_number() % BIG_N
        to = next_number() % BIG_N
        cost = 100_000 + next_number() % 900_000
        roads.append(Road(from_, to, cost))
    return roads


def a_single_node() -> None:
    eq(cheapest_from(1, [], 0), [0])
    eq(cheapest_path(1, [], 0, 0), [0])


def roads_are_one_way() -> None:
    eq(cheapest_from(2, [Road(1, 0, 3)], 0), [0, -1], "from 0")
    eq(cheapest_from(2, [Road(1, 0, 3)], 1), [3, 0], "from 1")


def more_stops_can_be_cheaper() -> None:
    eq(cheapest_from(4, EXAMPLE, 0), [0, 3, 1, 4], "from 0")
    eq(cheapest_from(4, EXAMPLE, 3), [-1, -1, -1, 0], "from 3")


def parallel_roads() -> None:
    roads = [Road(0, 1, 7), Road(0, 1, 2), Road(0, 1, 5), Road(1, 2, 4), Road(1, 2, 1)]
    eq(cheapest_from(3, roads, 0), [0, 2, 3])


def self_loops_and_free_roads() -> None:
    roads = [Road(0, 0, 0), Road(0, 1, 0), Road(1, 1, 4), Road(1, 0, 0), Road(1, 2, 0), Road(2, 2, 9)]
    eq(cheapest_from(3, roads, 0), [0, 0, 0])


def start_in_the_middle() -> None:
    ring = [Road(0, 1, 1), Road(1, 2, 1), Road(2, 3, 1), Road(3, 4, 1), Road(4, 0, 1)]
    eq(cheapest_from(5, ring, 2), [3, 4, 0, 1, 2])


def big_totals() -> None:
    roads = [
        Road(0, 1, 1_000_000_000),
        Road(1, 2, 1_000_000_000),
        Road(2, 3, 1_000_000_000),
        Road(3, 4, 1_000_000_000),
        Road(0, 4, 5_000_000_000),
    ]
    eq(cheapest_from(5, roads, 0), [0, 1_000_000_000, 2_000_000_000, 3_000_000_000, 4_000_000_000])
    check_path(roads, cheapest_path(5, roads, 0, 4), 0, 4, 4_000_000_000)


def no_path() -> None:
    eq(cheapest_path(3, [Road(0, 1, 1)], 0, 2), None, "no road reaches 2")
    eq(cheapest_path(2, [Road(1, 0, 1)], 0, 1), None, "the only road goes the other way")
    eq(cheapest_path(4, EXAMPLE, 3, 0), None, "3 has no outgoing roads")


def path_follows_cheapest_route() -> None:
    check_path(EXAMPLE, cheapest_path(4, EXAMPLE, 0, 3), 0, 3, 4)
    check_path(CITY, cheapest_path(7, CITY, 0, 6), 0, 6, 21)
    check_path(CITY, cheapest_path(7, CITY, 0, 3), 0, 3, 20)


def path_uses_cheapest_parallel_road() -> None:
    roads = [Road(0, 1, 9), Road(0, 1, 1), Road(1, 2, 1), Road(0, 2, 5)]
    check_path(roads, cheapest_path(3, roads, 0, 2), 0, 2, 2)


def tied_routes() -> None:
    diamond = [Road(0, 1, 1), Road(0, 2, 1), Road(1, 3, 1), Road(2, 3, 1)]
    check_path(diamond, cheapest_path(4, diamond, 0, 3), 0, 3, 2)


def path_through_free_roads() -> None:
    roads = [
        Road(0, 1, 0),
        Road(1, 0, 0),
        Road(1, 1, 0),
        Road(1, 2, 0),
        Road(2, 1, 0),
        Road(2, 3, 3),
        Road(0, 3, 4),
    ]
    check_path(roads, cheapest_path(4, roads, 0, 3), 0, 3, 3)
    check_path(roads, cheapest_path(4, roads, 2, 0), 2, 0, 0)


def large_map() -> None:
    roads = big_city()
    cost = within(3000, "cheapest_from on 100,000 nodes", lambda: cheapest_from(BIG_N, roads, 0))
    eq(len(cost), BIG_N, "length")
    eq(cost.count(-1), 0, "unreachable nodes")
    eq(sum(cost), 9_943_492_345, "sum of costs")
    eq(max(cost), 126_878, "largest cost")
    eq(cost[48_853], 126_878, "cost to node 48853")


def path_across_large_map() -> None:
    roads = big_city()
    path = within(3000, "cheapest_path on 100,000 nodes", lambda: cheapest_path(BIG_N, roads, 0, 48_853))
    check_path(roads, path, 0, 48_853, 126_878)


test("a single node", a_single_node)
test("unreachable nodes are -1", lambda: eq(cheapest_from(4, [Road(0, 1, 5)], 0), [0, 5, -1, -1]))
test("roads are one-way", roads_are_one_way)
test("a route with more stops can be cheaper", more_stops_can_be_cheaper)
test("parallel roads: the cheapest one counts", parallel_roads)
test("self-loops and free roads", self_loops_and_free_roads)
test("start in the middle", start_in_the_middle)
test("a small city", lambda: eq(cheapest_from(7, CITY, 0), [0, 7, 9, 20, 20, 11, 21]))
test("totals above 2^31 need 64-bit integers", big_totals)
test("path from a node to itself", lambda: eq(cheapest_path(3, [Road(0, 1, 1), Road(1, 0, 1), Road(1, 1, 0)], 1, 1), [1]))
test("no path to an unreachable node", no_path)
test("path follows the cheapest route", path_follows_cheapest_route)
test("path uses the cheapest parallel road", path_uses_cheapest_parallel_road)
test("any cheapest path is accepted when routes tie", tied_routes)
test("path through free roads and loops", path_through_free_roads)
test("100,000 nodes and 400,000 roads", large_map)
test("cheapest path across the large map", path_across_large_map)

run_tests()
