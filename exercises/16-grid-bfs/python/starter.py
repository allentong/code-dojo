# A grid is a list of equal-length rows. "#" is a wall; every other character
# is walkable. Moves go up, down, left or right.


def shortest_route(grid: list[str]) -> int:
    """Steps from S to E, or -1 if E can't be reached. There is exactly one S and one E."""
    raise NotImplementedError("TODO: implement shortest_route")


def count_zones(grid: list[str]) -> int:
    """The number of 4-connected regions of walkable cells."""
    raise NotImplementedError("TODO: implement count_zones")


def distance_to_courier(grid: list[str]) -> list[list[int]]:
    """For every cell, the steps to the nearest C. Walls and cells no courier
    can reach get -1."""
    raise NotImplementedError("TODO: implement distance_to_courier")
