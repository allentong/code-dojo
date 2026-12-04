// One log line: when it happened (milliseconds since the epoch) and its text.
export type LogEntry = { timestampMs: number; message: string };

export type Driver = { id: string; x: number; y: number };

// Merge streams that are each sorted by timestamp into one sorted list.
// Equal timestamps: lower stream index first, then original order.
export function mergeStreams(streams: readonly (readonly LogEntry[])[]): LogEntry[] {
  throw new Error("TODO: implement mergeStreams");
}

// Records latencies and reports the median of everything recorded so far.
export class LatencyTracker {
  // TODO: add your fields.

  constructor() {
    throw new Error("TODO: implement LatencyTracker");
  }

  record(ms: number): void {
    throw new Error("TODO: implement record");
  }

  // The middle value, or the average of the two middle values when the count
  // is even. Only called after at least one record.
  median(): number {
    throw new Error("TODO: implement median");
  }
}

// The ids of the k drivers nearest to (x, y), nearest first, ties by id.
export function kClosest(drivers: readonly Driver[], x: number, y: number, k: number): string[] {
  throw new Error("TODO: implement kClosest");
}
