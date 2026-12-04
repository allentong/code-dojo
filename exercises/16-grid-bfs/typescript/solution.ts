const STEPS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

// Walkable neighbours of (r, c), as [row, column] pairs.
function* neighbours(grid: readonly string[], r: number, c: number): Generator<[number, number]> {
  for (const [dr, dc] of STEPS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < grid.length && nc >= 0 && nc < grid[nr].length && grid[nr][nc] !== "#") yield [nr, nc];
  }
}

// Breadth-first search from every source at once. Returns each cell's steps
// to the nearest source, or -1 where no source can reach.
function distancesFrom(grid: readonly string[], sources: Array<[number, number]>): number[][] {
  const dist = grid.map((row) => new Array<number>(row.length).fill(-1));
  // Every cell enters the queue at most once, so an array with a moving head
  // index works as the queue.
  const queue: Array<[number, number]> = [];
  for (const [r, c] of sources) {
    dist[r][c] = 0;
    queue.push([r, c]);
  }
  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head];
    for (const [nr, nc] of neighbours(grid, r, c)) {
      if (dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1;
        queue.push([nr, nc]);
      }
    }
  }
  return dist;
}

function cellsWith(grid: readonly string[], ch: string): Array<[number, number]> {
  const found: Array<[number, number]> = [];
  grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) if (row[c] === ch) found.push([r, c]);
  });
  return found;
}

export function shortestRoute(grid: readonly string[]): number {
  const [[er, ec]] = cellsWith(grid, "E");
  return distancesFrom(grid, cellsWith(grid, "S"))[er][ec];
}

export function countZones(grid: readonly string[]): number {
  const seen = grid.map((row) => new Array<boolean>(row.length).fill(false));
  let zones = 0;
  grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === "#" || seen[r][c]) continue;
      zones++;
      // Flood the zone with an explicit stack; recursion this deep would
      // overflow the call stack.
      seen[r][c] = true;
      const stack: Array<[number, number]> = [[r, c]];
      for (let cell = stack.pop(); cell !== undefined; cell = stack.pop()) {
        for (const [nr, nc] of neighbours(grid, cell[0], cell[1])) {
          if (!seen[nr][nc]) {
            seen[nr][nc] = true;
            stack.push([nr, nc]);
          }
        }
      }
    }
  });
  return zones;
}

export function distanceToCourier(grid: readonly string[]): number[][] {
  return distancesFrom(grid, cellsWith(grid, "C"));
}
