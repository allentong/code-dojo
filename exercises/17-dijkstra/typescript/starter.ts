// A one-way road from `from` to `to`. Costs are never negative.
export type Road = readonly [from: number, to: number, cost: number];

// The cheapest total cost from `start` to every node 0..n-1: 0 for `start`,
// -1 for nodes no route reaches.
export function cheapestFrom(n: number, roads: readonly Road[], start: number): number[] {
  throw new Error("TODO: implement cheapestFrom");
}

// One cheapest route from `start` to `goal` as the list of nodes visited,
// `[start]` when they are equal, or null when no route reaches `goal`.
export function cheapestPath(n: number, roads: readonly Road[], start: number, goal: number): number[] | null {
  throw new Error("TODO: implement cheapestPath");
}
