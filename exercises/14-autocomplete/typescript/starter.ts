// Stores scored words and suggests the best completions for a prefix.
export class Autocomplete {
  // TODO: add your fields.

  constructor() {
    throw new Error("TODO: implement the constructor");
  }

  // Store `word` (lowercase a to z, non-empty). Adding a stored word replaces its score.
  add(word: string, score: number): void {
    throw new Error("TODO: implement add");
  }

  // Delete `word`. Return false if it isn't stored.
  remove(word: string): boolean {
    throw new Error("TODO: implement remove");
  }

  // How many stored words start with `prefix`. The empty prefix counts every word.
  countPrefix(prefix: string): number {
    throw new Error("TODO: implement countPrefix");
  }

  // Up to `k` stored words starting with `prefix`: highest score first, ties alphabetical.
  complete(prefix: string, k: number): string[] {
    throw new Error("TODO: implement complete");
  }
}
