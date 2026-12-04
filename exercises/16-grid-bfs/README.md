# Courier on a city grid

A delivery company models its city as a grid of blocks. Couriers need the shortest route between two points, the planning team wants to know how many separate zones the walls cut the city into, and dispatch wants to know how far each block is from the nearest courier. Write the three pieces.

## The grid

A grid is a list of rows, all the same length. Each character is one cell.

- `#` is a wall. Every other character is walkable, including `S`, `E` and `C`.
- From a cell you can move one step up, down, left or right. There are no diagonal moves, and you can't leave the grid.
- A grid may have no rows at all.

## Shortest route

`shortestRoute(grid)` returns the fewest steps from `S` to `E`, or -1 if `E` can't be reached. Every grid passed to it has exactly one `S` and one `E`.

```
S.#.
.##.
...E
```

The route goes down two cells, then right three: 5 steps.

## Zones

`countZones(grid)` returns the number of zones. A zone is a group of walkable cells that are connected through up, down, left and right moves. Cells that only touch at a corner are in different zones.

```
..#..
..#..
#####
.#.#.
```

This grid has 5 zones: the two blocks of four at the top and the three single cells at the bottom. A grid with no walkable cells has 0 zones.

## Distance to the nearest courier

`distanceToCourier(grid)` returns a grid of numbers the same shape as the input. Each walkable cell gets the number of steps to the nearest `C`. A `C` cell gets 0. Walls, and cells no courier can reach, get -1. If there are no couriers, every cell is -1.

```
C..#        0  1  2 -1
.#..        1 -1  2  1
...C        2  2  1  0
```

## Size limits

Grids are at most 1,000 by 1,000. One test counts zones on a 600 by 600 grid with no walls. A recursive flood fill on it goes 360,000 calls deep and overflows the call stack in most languages, so use an explicit queue or stack. The large tests also have about 1,700 couriers: a separate search from each courier, or from each cell, is far too slow.
