from collections import deque
from collections.abc import Iterator

Cell = tuple[int, int]

STEPS = ((-1, 0), (1, 0), (0, -1), (0, 1))


def neighbours(grid: list[str], r: int, c: int) -> Iterator[Cell]:
    """The walkable cells next to (r, c)."""
    for dr, dc in STEPS:
        nr, nc = r + dr, c + dc
        if 0 <= nr < len(grid) and 0 <= nc < len(grid[nr]) and grid[nr][nc] != "#":
            yield nr, nc


def cells_with(grid: list[str], ch: str) -> list[Cell]:
    return [(r, c) for r, row in enumerate(grid) for c, cell in enumerate(row) if cell == ch]


def distances_from(grid: list[str], sources: list[Cell]) -> list[list[int]]:
    """Breadth-first search from every source at once. Each cell gets its steps
    to the nearest source, or -1 where no source can reach."""
    dist = [[-1] * len(row) for row in grid]
    for r, c in sources:
        dist[r][c] = 0
    queue = deque(sources)
    while queue:
        r, c = queue.popleft()
        for nr, nc in neighbours(grid, r, c):
            if dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                queue.append((nr, nc))
    return dist


def shortest_route(grid: list[str]) -> int:
    """Steps from S to E, or -1 if E can't be reached. There is exactly one S and one E."""
    er, ec = cells_with(grid, "E")[0]
    return distances_from(grid, cells_with(grid, "S"))[er][ec]


def count_zones(grid: list[str]) -> int:
    """The number of 4-connected regions of walkable cells."""
    seen = [[False] * len(row) for row in grid]
    zones = 0
    for r, row in enumerate(grid):
        for c, cell in enumerate(row):
            if cell == "#" or seen[r][c]:
                continue
            zones += 1
            # Flood the zone with an explicit stack; recursion this deep would
            # pass the recursion limit.
            seen[r][c] = True
            stack = [(r, c)]
            while stack:
                cr, cc = stack.pop()
                for nr, nc in neighbours(grid, cr, cc):
                    if not seen[nr][nc]:
                        seen[nr][nc] = True
                        stack.append((nr, nc))
    return zones


def distance_to_courier(grid: list[str]) -> list[list[int]]:
    """For every cell, the steps to the nearest C. Walls and cells no courier
    can reach get -1."""
    return distances_from(grid, cells_with(grid, "C"))
