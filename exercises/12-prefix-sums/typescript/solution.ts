export class Flows {
  // prefix[i] is the sum of the first i days, so prefix[0] = 0.
  readonly #prefix: number[];

  constructor(amounts: readonly number[]) {
    this.#prefix = [0];
    for (const amount of amounts) this.#prefix.push(this.#prefix[this.#prefix.length - 1] + amount);
  }

  net(from: number, to: number): number {
    return this.#prefix[to] - this.#prefix[from];
  }
}

export function countPeriodsWithNet(amounts: readonly number[], k: number): number {
  // How often each prefix sum has appeared so far. The empty prefix counts
  // once, so periods that start on day 0 are found too.
  const seen = new Map<number, number>([[0, 1]]);
  let prefix = 0;
  let count = 0;
  for (const amount of amounts) {
    prefix += amount;
    // A period ending today sums to k when an earlier prefix is prefix - k.
    count += seen.get(prefix - k) ?? 0;
    seen.set(prefix, (seen.get(prefix) ?? 0) + 1);
  }
  return count;
}

export function longestBreakEven(amounts: readonly number[]): number {
  // The first index where each prefix sum appeared. Two equal prefixes mark
  // a run that sums to 0, and the earliest one gives the longest run.
  const firstSeen = new Map<number, number>([[0, 0]]);
  let prefix = 0;
  let best = 0;
  amounts.forEach((amount, i) => {
    prefix += amount;
    const start = firstSeen.get(prefix);
    if (start === undefined) firstSeen.set(prefix, i + 1);
    else best = Math.max(best, i + 1 - start);
  });
  return best;
}
