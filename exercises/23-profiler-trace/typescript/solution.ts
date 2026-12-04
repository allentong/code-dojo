export type Sample = { ts: number; stack: string[] };

export type TraceEvent = { kind: "start" | "end"; ts: number; name: string };

export function toEvents(samples: Sample[]): TraceEvent[] {
  const events: TraceEvent[] = [];
  let open: string[] = [];
  for (const { ts, stack } of samples) {
    switchStack(events, open, stack, ts);
    open = stack;
  }
  const last = samples.at(-1);
  if (last) switchStack(events, open, [], last.ts);
  return events;
}

// Appends the events that turn the `from` stack into the `to` stack.
function switchStack(events: TraceEvent[], from: string[], to: string[], ts: number): void {
  let common = 0;
  while (common < from.length && common < to.length && from[common] === to[common]) common++;
  for (let i = from.length - 1; i >= common; i--) events.push({ kind: "end", ts, name: from[i] });
  for (let i = common; i < to.length; i++) events.push({ kind: "start", ts, name: to[i] });
}

export function folded(samples: Sample[]): string[] {
  const counts = new Map<string, number>();
  for (const { stack } of samples) {
    if (stack.length === 0) continue;
    const key = stack.join(";");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  // The default sort compares character codes, which is the order we want.
  return [...counts.keys()].sort().map((key) => `${key} ${counts.get(key)}`);
}

export function hottest(samples: Sample[], k: number): string[] {
  const self = new Map<string, number>();
  for (let i = 0; i + 1 < samples.length; i++) {
    const { ts, stack } = samples[i];
    if (stack.length === 0) continue;
    const leaf = stack[stack.length - 1];
    self.set(leaf, (self.get(leaf) ?? 0) + samples[i + 1].ts - ts);
  }
  return [...self]
    .sort(([nameA, totalA], [nameB, totalB]) => totalB - totalA || (nameA < nameB ? -1 : nameA > nameB ? 1 : 0))
    .slice(0, k)
    .map(([name, total]) => `${name} ${total}`);
}
