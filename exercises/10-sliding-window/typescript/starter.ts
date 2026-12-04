// Length of the longest substring of `s` with no repeated character.
export function longestUniqueRun(s: string): number {
  throw new Error("TODO: implement longestUniqueRun");
}

// `timestamps` are sorted ascending and may repeat; `windowMs` is at least 1.
// Return the largest number of timestamps inside any window [t, t + windowMs).
export function busiestWindow(timestamps: number[], windowMs: number): number {
  throw new Error("TODO: implement busiestWindow");
}

// Allows each user at most `limit` requests in any rolling window of `windowMs`.
export class RateLimiter {
  constructor(limit: number, windowMs: number) {
    throw new Error("TODO: implement RateLimiter");
  }

  // True when the user has fewer than `limit` allowed requests with a timestamp
  // greater than nowMs - windowMs. An allowed request counts; a denied one
  // doesn't. `nowMs` never decreases from one call to the next.
  allow(userId: string, nowMs: number): boolean {
    throw new Error("TODO: implement allow");
  }
}
