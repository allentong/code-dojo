export function bundles(prices: readonly number[], budget: number): number[][] {
  const sorted = [...prices].sort((a, b) => a - b);
  const results: number[][] = [];
  const bundle: number[] = [];
  // Only prices from index `from` on may be added, so every bundle stays
  // ascending and no combination is built twice.
  const extend = (from: number, remaining: number): void => {
    if (remaining === 0) {
      results.push([...bundle]);
      return;
    }
    for (let i = from; i < sorted.length && sorted[i] <= remaining; i++) {
      bundle.push(sorted[i]);
      extend(i, remaining - sorted[i]);
      bundle.pop();
    }
  };
  extend(0, budget);
  return results;
}

export function orderings(items: readonly string[]): string[][] {
  const sorted = [...items].sort();
  const results: string[][] = [];
  const order: string[] = [];
  const used = new Array<boolean>(sorted.length).fill(false);
  const extend = (): void => {
    if (order.length === sorted.length) {
      results.push([...order]);
      return;
    }
    for (let i = 0; i < sorted.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      order.push(sorted[i]);
      extend();
      order.pop();
      used[i] = false;
    }
  };
  extend();
  return results;
}

export function splitPhrase(text: string, words: readonly string[]): string[] {
  const results: string[] = [];
  const picked: string[] = [];
  // Positions whose remaining text can't be split. Without this, a long text
  // with no answer is explored again and again, exponentially.
  const deadEnds = new Set<number>();
  // Adds every split of text[start..] to `results`; returns whether there was one.
  const extend = (start: number): boolean => {
    if (start === text.length) {
      results.push(picked.join(" "));
      return true;
    }
    if (deadEnds.has(start)) return false;
    let found = false;
    for (const word of words) {
      if (!text.startsWith(word, start)) continue;
      picked.push(word);
      if (extend(start + word.length)) found = true;
      picked.pop();
    }
    if (!found) deadEnds.add(start);
    return found;
  };
  extend(0);
  return results.sort();
}
