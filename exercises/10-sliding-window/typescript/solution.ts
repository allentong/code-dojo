export function longestUniqueRun(s: string): number {
  const lastSeen = new Map<string, number>();
  let start = 0; // first index of the current run
  let best = 0;
  let i = 0;
  for (const ch of s) {
    const prev = lastSeen.get(ch);
    // Only a repeat inside the current run moves the start. Older ones are
    // already behind it, and the start never moves backwards.
    if (prev !== undefined && prev >= start) start = prev + 1;
    lastSeen.set(ch, i);
    i++;
    best = Math.max(best, i - start);
  }
  return best;
}

export function busiestWindow(timestamps: number[], windowMs: number): number {
  let best = 0;
  let left = 0;
  for (let right = 0; right < timestamps.length; right++) {
    // Drop everything too old to share a window with timestamps[right].
    while (timestamps[right] - timestamps[left] >= windowMs) left++;
    best = Math.max(best, right - left + 1);
  }
  return best;
}

// An array with a moving head, so shift is O(1) amortized.
class Queue {
  #items: number[] = [];
  #head = 0;

  get size(): number {
    return this.#items.length - this.#head;
  }

  // The oldest value. Only call it when size > 0.
  front(): number {
    return this.#items[this.#head];
  }

  push(value: number): void {
    this.#items.push(value);
  }

  shift(): void {
    this.#head++;
    // Drop the used-up prefix once it is half the array.
    if (this.#head * 2 >= this.#items.length) {
      this.#items = this.#items.slice(this.#head);
      this.#head = 0;
    }
  }
}

export class RateLimiter {
  readonly #limit: number;
  readonly #windowMs: number;
  // Each user's allowed timestamps inside the window, oldest first.
  readonly #users = new Map<string, Queue>();

  constructor(limit: number, windowMs: number) {
    this.#limit = limit;
    this.#windowMs = windowMs;
  }

  allow(userId: string, nowMs: number): boolean {
    let times = this.#users.get(userId);
    if (times === undefined) {
      times = new Queue();
      this.#users.set(userId, times);
    }
    const expired = nowMs - this.#windowMs;
    while (times.size > 0 && times.front() <= expired) times.shift();
    if (times.size >= this.#limit) return false;
    times.push(nowMs);
    return true;
  }
}
