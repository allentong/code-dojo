// Every combination of `prices` (each usable any number of times) that costs
// exactly `budget`. Each bundle is ascending; the list is in lexicographic
// order. Prices are distinct and positive.
export function bundles(prices: readonly number[], budget: number): number[][] {
  throw new Error("TODO: implement bundles");
}

// Every ordering of the distinct `items`, in lexicographic order (compare
// element by element).
export function orderings(items: readonly string[]): string[][] {
  throw new Error("TODO: implement orderings");
}

// Every way to split `text` into words from `words` (each usable any number of
// times), as the words joined by single spaces, sorted.
export function splitPhrase(text: string, words: readonly string[]): string[] {
  throw new Error("TODO: implement splitPhrase");
}
