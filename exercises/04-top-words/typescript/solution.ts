export function topWords(text: string, k: number): Array<[string, number]> {
  const counts = new Map<string, number>();
  for (const [match] of text.matchAll(/[A-Za-z]+/g)) {
    const word = match.toLowerCase();
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  // Words are distinct map keys, so the alphabetical tie-break never sees equal words.
  return [...counts]
    .sort(([wordA, countA], [wordB, countB]) => countB - countA || (wordA < wordB ? -1 : 1))
    .slice(0, k);
}
