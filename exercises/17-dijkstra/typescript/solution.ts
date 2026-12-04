// A one-way road from `from` to `to`. Costs are never negative.
export type Road = readonly [from: number, to: number, cost: number];

export function cheapestFrom(n: number, roads: readonly Road[], start: number): number[] {
  return dijkstra(n, roads, start).cost;
}

export function cheapestPath(n: number, roads: readonly Road[], start: number, goal: number): number[] | null {
  const { cost, prev } = dijkstra(n, roads, start);
  if (cost[goal] === -1) return null;
  const path = [goal];
  for (let node = goal; node !== start; ) {
    node = prev[node];
    path.push(node);
  }
  return path.reverse();
}

// cost[v] is the cheapest total from start to v (-1 if unreachable), and
// prev[v] is the node before v on one cheapest route.
function dijkstra(n: number, roads: readonly Road[], start: number): { cost: number[]; prev: number[] } {
  const outgoing: Array<Array<[to: number, cost: number]>> = Array.from({ length: n }, () => []);
  for (const [from, to, cost] of roads) outgoing[from].push([to, cost]);

  const cost = new Array<number>(n).fill(-1);
  const prev = new Array<number>(n).fill(-1);
  const queue = new MinHeap();
  cost[start] = 0;
  queue.push(0, start);
  while (queue.size > 0) {
    const [total, node] = queue.pop();
    // A node can sit in the queue several times; only its cheapest entry counts.
    if (total > cost[node]) continue;
    for (const [next, step] of outgoing[node]) {
      const candidate = total + step;
      if (cost[next] === -1 || candidate < cost[next]) {
        cost[next] = candidate;
        prev[next] = node;
        queue.push(candidate, next);
      }
    }
  }
  return { cost, prev };
}

// A binary min-heap of [priority, node] pairs. JavaScript has no built-in
// priority queue.
class MinHeap {
  readonly #items: Array<[priority: number, node: number]> = [];

  get size(): number {
    return this.#items.length;
  }

  push(priority: number, node: number): void {
    const items = this.#items;
    items.push([priority, node]);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (items[parent][0] <= items[i][0]) break;
      [items[parent], items[i]] = [items[i], items[parent]];
      i = parent;
    }
  }

  // Removes and returns the pair with the smallest priority. The heap must not be empty.
  pop(): [priority: number, node: number] {
    const items = this.#items;
    const top = items[0];
    const last = items.pop()!;
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < items.length && items[left][0] < items[smallest][0]) smallest = left;
        if (right < items.length && items[right][0] < items[smallest][0]) smallest = right;
        if (smallest === i) break;
        [items[smallest], items[i]] = [items[i], items[smallest]];
        i = smallest;
      }
    }
    return top;
  }
}
