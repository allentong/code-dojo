export type BuildResult = { ok: true; order: string[] } | { ok: false; blocked: string[] };

export function buildOrder(tasks: readonly string[], deps: ReadonlyArray<readonly [string, string]>): BuildResult {
  const dependents = new Map<string, string[]>(tasks.map((task) => [task, []]));
  const unmet = new Map<string, number>(tasks.map((task) => [task, 0]));
  // Every task named in deps is in tasks, so these lookups succeed. A repeated
  // dependency is counted twice and released twice, so it needs no special case.
  for (const [before, after] of deps) {
    dependents.get(before)!.push(after);
    unmet.set(after, unmet.get(after)! + 1);
  }

  const ready = tasks.filter((task) => unmet.get(task) === 0).sort();
  const order: string[] = [];
  while (ready.length > 0) {
    const task = ready.shift()!;
    order.push(task);
    for (const next of dependents.get(task)!) {
      const remaining = unmet.get(next)! - 1;
      unmet.set(next, remaining);
      if (remaining === 0) insertSorted(ready, next);
    }
  }

  if (order.length === tasks.length) return { ok: true, order };
  return { ok: false, blocked: tasks.filter((task) => unmet.get(task) !== 0).sort() };
}

// Keeps `sorted` in ascending order. JavaScript has no built-in priority queue;
// a sorted array is simple and fast enough here.
function insertSorted(sorted: string[], item: string): void {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (sorted[mid] < item) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  sorted.splice(lo, 0, item);
}
