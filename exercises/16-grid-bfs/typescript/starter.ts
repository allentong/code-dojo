// A grid is a list of equal-length rows. "#" is a wall; every other character
// is walkable. Moves go up, down, left or right.

// Steps from S to E, or -1 if E can't be reached. There is exactly one S and one E.
export function shortestRoute(grid: readonly string[]): number {
  throw new Error("TODO: implement shortestRoute");
}

// The number of 4-connected regions of walkable cells.
export function countZones(grid: readonly string[]): number {
  throw new Error("TODO: implement countZones");
}

// For every cell, the steps to the nearest C. Walls and cells no courier can
// reach get -1.
export function distanceToCourier(grid: readonly string[]): number[][] {
  throw new Error("TODO: implement distanceToCourier");
}
