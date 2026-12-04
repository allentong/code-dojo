import { check, eq, run, test, within } from "./dojo.js";
import { cheapestFrom, cheapestPath, type Road } from "./solution.js";

// Fails unless `path` goes from start to goal along existing roads and its
// total, taking the cheapest road for each step, is `expected`. Any cheapest
// route passes.
function checkPath(roads: readonly Road[], path: number[] | null, start: number, goal: number, expected: number): void {
  check(path !== null, `expected a route from ${start} to ${goal}, got null`);
  const route = path as number[];
  check(route.length > 0, "the route is empty");
  eq(route[0], start, "first node");
  eq(route[route.length - 1], goal, "last node");
  const cheapestRoad = new Map<string, number>();
  for (const [from, to, cost] of roads) {
    const key = `${from} ${to}`;
    cheapestRoad.set(key, Math.min(cost, cheapestRoad.get(key) ?? Infinity));
  }
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    const cost = cheapestRoad.get(`${route[i - 1]} ${route[i]}`);
    check(cost !== undefined, `step ${i} goes from ${route[i - 1]} to ${route[i]}, but there is no such road`);
    total += cost as number;
  }
  eq(total, expected, "route cost");
}

const EXAMPLE: Road[] = [
  [0, 1, 10],
  [0, 2, 1],
  [2, 1, 2],
  [1, 3, 1],
  [2, 3, 7],
];

const CITY: Road[] = [
  [0, 1, 7],
  [0, 2, 9],
  [0, 5, 14],
  [1, 2, 10],
  [1, 3, 15],
  [2, 3, 11],
  [2, 5, 2],
  [3, 4, 6],
  [5, 4, 9],
  [4, 6, 1],
  [6, 3, 1],
];

const BIG_N = 100_000;

// A ring road with cheap tolls through every node, listed backwards, plus
// expressways between random nodes with expensive tolls. The numbers come
// from a seeded generator, so every language builds the same map.
function bigCity(): Road[] {
  let state = 1;
  const next = () => (state = (state * 48271) % 2147483647);
  const roads: Road[] = [];
  for (let i = BIG_N - 1; i >= 0; i--) {
    roads.push([i, (i + 1) % BIG_N, next() % 10]);
  }
  while (roads.length < 400_000) {
    const from = next() % BIG_N;
    const to = next() % BIG_N;
    const cost = 100_000 + (next() % 900_000);
    roads.push([from, to, cost]);
  }
  return roads;
}

test("a single node", () => {
  eq(cheapestFrom(1, [], 0), [0]);
  eq(cheapestPath(1, [], 0, 0), [0]);
});
test("unreachable nodes are -1", () => eq(cheapestFrom(4, [[0, 1, 5]], 0), [0, 5, -1, -1]));
test("roads are one-way", () => {
  eq(cheapestFrom(2, [[1, 0, 3]], 0), [0, -1], "from 0");
  eq(cheapestFrom(2, [[1, 0, 3]], 1), [3, 0], "from 1");
});
test("a route with more stops can be cheaper", () => {
  eq(cheapestFrom(4, EXAMPLE, 0), [0, 3, 1, 4], "from 0");
  eq(cheapestFrom(4, EXAMPLE, 3), [-1, -1, -1, 0], "from 3");
});
test("parallel roads: the cheapest one counts", () => {
  const roads: Road[] = [
    [0, 1, 7],
    [0, 1, 2],
    [0, 1, 5],
    [1, 2, 4],
    [1, 2, 1],
  ];
  eq(cheapestFrom(3, roads, 0), [0, 2, 3]);
});
test("self-loops and free roads", () => {
  const roads: Road[] = [
    [0, 0, 0],
    [0, 1, 0],
    [1, 1, 4],
    [1, 0, 0],
    [1, 2, 0],
    [2, 2, 9],
  ];
  eq(cheapestFrom(3, roads, 0), [0, 0, 0]);
});
test("start in the middle", () => {
  const ring: Road[] = [
    [0, 1, 1],
    [1, 2, 1],
    [2, 3, 1],
    [3, 4, 1],
    [4, 0, 1],
  ];
  eq(cheapestFrom(5, ring, 2), [3, 4, 0, 1, 2]);
});
test("a small city", () => eq(cheapestFrom(7, CITY, 0), [0, 7, 9, 20, 20, 11, 21]));
test("totals above 2^31 need 64-bit integers", () => {
  const roads: Road[] = [
    [0, 1, 1_000_000_000],
    [1, 2, 1_000_000_000],
    [2, 3, 1_000_000_000],
    [3, 4, 1_000_000_000],
    [0, 4, 5_000_000_000],
  ];
  eq(cheapestFrom(5, roads, 0), [0, 1_000_000_000, 2_000_000_000, 3_000_000_000, 4_000_000_000]);
  checkPath(roads, cheapestPath(5, roads, 0, 4), 0, 4, 4_000_000_000);
});
test("path from a node to itself", () => {
  eq(cheapestPath(3, [[0, 1, 1], [1, 0, 1], [1, 1, 0]], 1, 1), [1]);
});
test("no path to an unreachable node", () => {
  eq(cheapestPath(3, [[0, 1, 1]], 0, 2), null, "no road reaches 2");
  eq(cheapestPath(2, [[1, 0, 1]], 0, 1), null, "the only road goes the other way");
  eq(cheapestPath(4, EXAMPLE, 3, 0), null, "3 has no outgoing roads");
});
test("path follows the cheapest route", () => {
  checkPath(EXAMPLE, cheapestPath(4, EXAMPLE, 0, 3), 0, 3, 4);
  checkPath(CITY, cheapestPath(7, CITY, 0, 6), 0, 6, 21);
  checkPath(CITY, cheapestPath(7, CITY, 0, 3), 0, 3, 20);
});
test("path uses the cheapest parallel road", () => {
  const roads: Road[] = [
    [0, 1, 9],
    [0, 1, 1],
    [1, 2, 1],
    [0, 2, 5],
  ];
  checkPath(roads, cheapestPath(3, roads, 0, 2), 0, 2, 2);
});
test("any cheapest path is accepted when routes tie", () => {
  const diamond: Road[] = [
    [0, 1, 1],
    [0, 2, 1],
    [1, 3, 1],
    [2, 3, 1],
  ];
  checkPath(diamond, cheapestPath(4, diamond, 0, 3), 0, 3, 2);
});
test("path through free roads and loops", () => {
  const roads: Road[] = [
    [0, 1, 0],
    [1, 0, 0],
    [1, 1, 0],
    [1, 2, 0],
    [2, 1, 0],
    [2, 3, 3],
    [0, 3, 4],
  ];
  checkPath(roads, cheapestPath(4, roads, 0, 3), 0, 3, 3);
  checkPath(roads, cheapestPath(4, roads, 2, 0), 2, 0, 0);
});
test("100,000 nodes and 400,000 roads", () => {
  const roads = bigCity();
  const cost = within(3000, "cheapestFrom on 100,000 nodes", () => cheapestFrom(BIG_N, roads, 0));
  eq(cost.length, BIG_N, "length");
  eq(cost.filter((c) => c === -1).length, 0, "unreachable nodes");
  eq(cost.reduce((a, b) => a + b, 0), 9_943_492_345, "sum of costs");
  eq(cost.reduce((a, b) => Math.max(a, b), 0), 126_878, "largest cost");
  eq(cost[48_853], 126_878, "cost to node 48853");
});
test("cheapest path across the large map", () => {
  const roads = bigCity();
  const path = within(3000, "cheapestPath on 100,000 nodes", () => cheapestPath(BIG_N, roads, 0, 48_853));
  checkPath(roads, path, 0, 48_853, 126_878);
});

await run();
