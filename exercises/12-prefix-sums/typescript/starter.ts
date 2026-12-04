// Net amounts over ranges of a ledger of daily amounts in cents.
export class Flows {
  // TODO: add your fields.

  // Build once from the ledger, in O(n).
  constructor(amounts: readonly number[]) {
    throw new Error("TODO: implement Flows");
  }

  // The sum of amounts[from..to): day `from` included, day `to` excluded.
  // 0 <= from <= to <= amounts.length. O(1) per call.
  net(from: number, to: number): number {
    throw new Error("TODO: implement net");
  }
}

// How many non-empty runs of consecutive days sum to exactly `k`.
export function countPeriodsWithNet(amounts: readonly number[], k: number): number {
  throw new Error("TODO: implement countPeriodsWithNet");
}

// The length of the longest run of consecutive days that sums to 0, or 0.
export function longestBreakEven(amounts: readonly number[]): number {
  throw new Error("TODO: implement longestBreakEven");
}
