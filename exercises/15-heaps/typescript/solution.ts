// One log line: when it happened (milliseconds since the epoch) and its text.
export type LogEntry = { timestampMs: number; message: string };

export type Driver = { id: string; x: number; y: number };

// A binary heap over an array. `less(a, b)` says whether a belongs nearer the
// top than b, so the same class works as a min-heap or a max-heap.
// TypeScript has no built-in priority queue.
class Heap<T> {
  readonly #items: T[] = [];
  readonly #less: (a: T, b: T) => boolean;

  constructor(less: (a: T, b: T) => boolean) {
    this.#less = less;
  }

  get size(): number {
    return this.#items.length;
  }

  peek(): T | undefined {
    return this.#items[0];
  }

  push(item: T): void {
    const items = this.#items;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.#less(items[i], items[parent])) break;
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  pop(): T | undefined {
    const items = this.#items;
    const top = items[0];
    const last = items.pop();
    if (last === undefined || items.length === 0) return top;
    items[0] = last;
    let i = 0;
    for (;;) {
      const left = 2 * i + 1;
      const right = left + 1;
      let best = i;
      if (left < items.length && this.#less(items[left], items[best])) best = left;
      if (right < items.length && this.#less(items[right], items[best])) best = right;
      if (best === i) break;
      [items[i], items[best]] = [items[best], items[i]];
      i = best;
    }
    return top;
  }
}

export function mergeStreams(streams: readonly (readonly LogEntry[])[]): LogEntry[] {
  // The heap holds one [stream, position] cursor per stream that still has
  // entries. Equal timestamps go to the lower stream index.
  const at = ([stream, pos]: [number, number]) => streams[stream][pos].timestampMs;
  const heads = new Heap<[number, number]>((a, b) => at(a) < at(b) || (at(a) === at(b) && a[0] < b[0]));
  streams.forEach((stream, s) => {
    if (stream.length > 0) heads.push([s, 0]);
  });

  const merged: LogEntry[] = [];
  for (let head = heads.pop(); head !== undefined; head = heads.pop()) {
    const [s, pos] = head;
    merged.push(streams[s][pos]);
    if (pos + 1 < streams[s].length) heads.push([s, pos + 1]);
  }
  return merged;
}

export class LatencyTracker {
  // `lower` holds the smaller half with its largest value on top, `upper` the
  // larger half with its smallest on top. `lower` has as many values as
  // `upper`, or one more, so the median is always at the top.
  readonly #lower = new Heap<number>((a, b) => a > b);
  readonly #upper = new Heap<number>((a, b) => a < b);

  record(ms: number): void {
    const lowTop = this.#lower.peek();
    if (lowTop === undefined || ms <= lowTop) {
      this.#lower.push(ms);
    } else {
      this.#upper.push(ms);
    }
    if (this.#lower.size > this.#upper.size + 1) {
      this.#upper.push(this.#lower.pop() as number);
    } else if (this.#upper.size > this.#lower.size) {
      this.#lower.push(this.#upper.pop() as number);
    }
  }

  median(): number {
    const low = this.#lower.peek() as number;
    if (this.#lower.size > this.#upper.size) return low;
    return (low + (this.#upper.peek() as number)) / 2;
  }
}

export function kClosest(drivers: readonly Driver[], x: number, y: number, k: number): string[] {
  type Ranked = { dist: number; id: string };
  // A max-heap of the best k so far: the top is the worst of them, the one to drop.
  const best = new Heap<Ranked>((a, b) => a.dist > b.dist || (a.dist === b.dist && a.id > b.id));
  for (const d of drivers) {
    const dx = d.x - x;
    const dy = d.y - y;
    best.push({ dist: dx * dx + dy * dy, id: d.id });
    if (best.size > k) best.pop();
  }

  const ids: string[] = [];
  for (let worst = best.pop(); worst !== undefined; worst = best.pop()) ids.push(worst.id);
  return ids.reverse();
}
