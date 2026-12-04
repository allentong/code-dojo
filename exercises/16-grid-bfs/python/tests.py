from dojo import eq, run_tests, test, within
from solution import count_zones, distance_to_courier, shortest_route


def city_grid() -> list[str]:
    """A seeded 600 x 600 city: about 25% walls and 0.5% couriers, S in the
    top-left corner and E in the bottom-right corner."""
    n = 600
    state = 7
    rows = []
    for _ in range(n):
        row = []
        for _ in range(n):
            state = state * 48271 % 2147483647
            v = state % 1000
            row.append("#" if v < 250 else "C" if v < 255 else ".")
        rows.append("".join(row))
    rows[0] = "S" + rows[0][1:]
    rows[-1] = rows[-1][:-1] + "E"
    return rows


CITY = city_grid()


def route_next_to_end() -> None:
    eq(shortest_route(["SE"]), 1)
    eq(shortest_route(["E", "S"]), 1)


def route_walled_off() -> None:
    eq(shortest_route(["S#E"]), -1)
    eq(shortest_route(["S.", "##", ".E"]), -1)


def zones_empty() -> None:
    eq(count_zones([]), 0)
    eq(count_zones(["##", "##"]), 0)


def zones_diagonal() -> None:
    eq(count_zones([".#", "#."]), 2)
    eq(count_zones([".#.#", "#.#.", ".#.#", "#.#."]), 8)


def zones_open_grid() -> None:
    grid = ["." * 600] * 600
    eq(within(1000, "600 x 600 open grid", lambda: count_zones(grid)), 1)


def couriers_none() -> None:
    eq(distance_to_courier(["S.", ".E"]), [[-1, -1], [-1, -1]])
    eq(distance_to_courier([]), [])


def large_route() -> None:
    eq(within(1000, "route on a 600 x 600 grid", lambda: shortest_route(CITY)), 1198)


def large_zones() -> None:
    eq(within(1000, "zones on a 600 x 600 grid", lambda: count_zones(CITY)), 1236)


def large_couriers() -> None:
    dist = within(1000, "courier distances on a 600 x 600 grid", lambda: distance_to_courier(CITY))
    eq(len(dist), 600, "rows")
    eq({len(row) for row in dist}, {600}, "columns")
    flat = [d for row in dist for d in row]
    eq(sum(d for d in flat if d >= 0), 2_859_576, "sum of the distances")
    eq(flat.count(-1), 91_812, "cells with -1")
    eq(max(flat), 38, "largest distance")


test("route: start next to end", route_next_to_end)
test("route: around the walls", lambda: eq(shortest_route(["S.#.", ".##.", "...E"]), 5))
test(
    "route: shortest of several paths",
    lambda: eq(shortest_route(["S...#", ".##.#", ".#...", ".#.#.", "...#E"]), 8),
)
test("route: walled off", route_walled_off)
test("route: every non-wall character is walkable", lambda: eq(shortest_route(["S.C.x", "####.", "E...."]), 10))
test("route: single column", lambda: eq(shortest_route(["S", ".", ".", "E"]), 3))
test("zones: no rows or no walkable cells", zones_empty)
test("zones: separate regions", lambda: eq(count_zones(["..#..", "..#..", "#####", ".#.#."]), 5))
test("zones: diagonal neighbours are not connected", zones_diagonal)
test(
    "zones: a winding region is one zone",
    lambda: eq(count_zones([".......", "######.", ".....#.", ".###.#.", ".#...#.", ".#####.", "......."]), 1),
)
test("zones: 600 x 600 open grid is one zone", zones_open_grid)
test(
    "couriers: one courier in an open grid",
    lambda: eq(distance_to_courier(["...", ".C.", "..."]), [[2, 1, 2], [1, 0, 1], [2, 1, 2]]),
)
test(
    "couriers: nearest of two, walls are -1",
    lambda: eq(distance_to_courier(["C..#", ".#..", "...C"]), [[0, 1, 2, -1], [1, -1, 2, 1], [2, 2, 1, 0]]),
)
test(
    "couriers: cells no courier can reach are -1",
    lambda: eq(distance_to_courier(["C.#..", "..#.."]), [[0, 1, -1, -1, -1], [1, 2, -1, -1, -1]]),
)
test("couriers: no couriers", couriers_none)
test("large: route across a 600 x 600 grid with walls", large_route)
test("large: zones in a 600 x 600 grid with walls", large_zones)
test("large: courier distances on a 600 x 600 grid with walls", large_couriers)

run_tests()
