// Either every task in a valid order, or the tasks that can never run.
export type BuildResult = { ok: true; order: string[] } | { ok: false; blocked: string[] };

// Order `tasks` so that for every [a, b] in `deps`, a comes before b. When
// several tasks are ready, take the alphabetically smallest. If a cycle makes
// some tasks impossible, return all of them, sorted, as `blocked`.
export function buildOrder(tasks: readonly string[], deps: ReadonlyArray<readonly [string, string]>): BuildResult {
  throw new Error("TODO: implement buildOrder");
}
