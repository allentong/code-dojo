import { eq, run, test, within } from "./dojo.js";
import { countZones, distanceToCourier, shortestRoute } from "./solution.js";

// A seeded 600 x 600 city: about 25% walls and 0.5% couriers, S in the top-left
// corner and E in the bottom-right corner.
function cityGrid(): string[] {
  const n = 600;
  let state = 7;
  const rows: string[] = [];
  for (let r = 0; r < n; r++) {
    let row = "";
    for (let c = 0; c < n; c++) {
      state = (state * 48271) % 2147483647;
      const v = state % 1000;
      row += v < 250 ? "#" : v < 255 ? "C" : ".";
    }
    rows.push(row);
  }
  rows[0] = "S" + rows[0].slice(1);
  rows[n - 1] = rows[n - 1].slice(0, n - 1) + "E";
  return rows;
}

const city = cityGrid();

test("route: start next to end", () => {
  eq(shortestRoute(["SE"]), 1);
  eq(shortestRoute(["E", "S"]), 1);
});

test("route: around the walls", () => {
  eq(shortestRoute(["S.#.", ".##.", "...E"]), 5);
});

test("route: shortest of several paths", () => {
  eq(shortestRoute(["S...#", ".##.#", ".#...", ".#.#.", "...#E"]), 8);
});

test("route: walled off", () => {
  eq(shortestRoute(["S#E"]), -1);
  eq(shortestRoute(["S.", "##", ".E"]), -1);
});

test("route: every non-wall character is walkable", () => {
  eq(shortestRoute(["S.C.x", "####.", "E...."]), 10);
});

test("route: single column", () => {
  eq(shortestRoute(["S", ".", ".", "E"]), 3);
});

test("zones: no rows or no walkable cells", () => {
  eq(countZones([]), 0);
  eq(countZones(["##", "##"]), 0);
});

test("zones: separate regions", () => {
  eq(countZones(["..#..", "..#..", "#####", ".#.#."]), 5);
});

test("zones: diagonal neighbours are not connected", () => {
  eq(countZones([".#", "#."]), 2);
  eq(countZones([".#.#", "#.#.", ".#.#", "#.#."]), 8);
});

test("zones: a winding region is one zone", () => {
  eq(countZones([".......", "######.", ".....#.", ".###.#.", ".#...#.", ".#####.", "......."]), 1);
});

test("zones: 600 x 600 open grid is one zone", () => {
  const open = new Array<string>(600).fill(".".repeat(600));
  eq(within(1000, "600 x 600 open grid", () => countZones(open)), 1);
});

test("couriers: one courier in an open grid", () => {
  eq(distanceToCourier(["...", ".C.", "..."]), [
    [2, 1, 2],
    [1, 0, 1],
    [2, 1, 2],
  ]);
});

test("couriers: nearest of two, walls are -1", () => {
  eq(distanceToCourier(["C..#", ".#..", "...C"]), [
    [0, 1, 2, -1],
    [1, -1, 2, 1],
    [2, 2, 1, 0],
  ]);
});

test("couriers: cells no courier can reach are -1", () => {
  eq(distanceToCourier(["C.#..", "..#.."]), [
    [0, 1, -1, -1, -1],
    [1, 2, -1, -1, -1],
  ]);
});

test("couriers: no couriers", () => {
  eq(distanceToCourier(["S.", ".E"]), [
    [-1, -1],
    [-1, -1],
  ]);
  eq(distanceToCourier([]), []);
});

test("large: route across a 600 x 600 grid with walls", () => {
  eq(within(1000, "route on a 600 x 600 grid", () => shortestRoute(city)), 1198);
});

test("large: zones in a 600 x 600 grid with walls", () => {
  eq(within(1000, "zones on a 600 x 600 grid", () => countZones(city)), 1236);
});

test("large: courier distances on a 600 x 600 grid with walls", () => {
  const dist = within(1000, "courier distances on a 600 x 600 grid", () => distanceToCourier(city));
  eq(dist.length, 600, "rows");
  let sum = 0;
  let unreachable = 0;
  let farthest = 0;
  for (const row of dist) {
    eq(row.length, 600, "columns");
    for (const d of row) {
      if (d < 0) unreachable++;
      else sum += d;
      farthest = Math.max(farthest, d);
    }
  }
  eq(sum, 2_859_576, "sum of the distances");
  eq(unreachable, 91_812, "cells with -1");
  eq(farthest, 38, "largest distance");
});

await run();
