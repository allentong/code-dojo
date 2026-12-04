// One profiler sample: the call stack at time `ts`, outermost frame first.
export type Sample = { ts: number; stack: string[] };

// A function frame starting or ending at time `ts`.
export type TraceEvent = { kind: "start" | "end"; ts: number; name: string };

// Level 1: start and end events from consecutive stacks.
export function toEvents(samples: Sample[]): TraceEvent[] {
  throw new Error("TODO: implement toEvents");
}

// Level 2: "main;a;b 3" lines, one per distinct non-empty stack, sorted by stack text.
export function folded(samples: Sample[]): string[] {
  throw new Error("TODO: implement folded");
}

// Level 3: "name total" lines by self time, largest first, ties by name, at most k.
export function hottest(samples: Sample[], k: number): string[] {
  throw new Error("TODO: implement hottest");
}
