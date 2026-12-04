class TrieNode {
  readonly children = new Map<string, TrieNode>();
  // The score of the stored word that ends here, if there is one.
  score: number | undefined = undefined;
  // How many stored words are in this subtree, this node included.
  count = 0;
}

export class Autocomplete {
  readonly #root = new TrieNode();

  add(word: string, score: number): void {
    const isNew = this.#find(word)?.score === undefined;
    let node = this.#root;
    if (isNew) node.count++;
    for (const ch of word) {
      let child = node.children.get(ch);
      if (child === undefined) {
        child = new TrieNode();
        node.children.set(ch, child);
      }
      node = child;
      if (isNew) node.count++;
    }
    node.score = score;
  }

  remove(word: string): boolean {
    if (this.#find(word)?.score === undefined) return false;
    let node = this.#root;
    node.count--;
    for (const ch of word) {
      const child = node.children.get(ch) as TrieNode;
      child.count--;
      if (child.count === 0) {
        // Nothing else is stored below, so drop the whole branch.
        node.children.delete(ch);
        return true;
      }
      node = child;
    }
    node.score = undefined;
    return true;
  }

  countPrefix(prefix: string): number {
    return this.#find(prefix)?.count ?? 0;
  }

  complete(prefix: string, k: number): string[] {
    const start = this.#find(prefix);
    if (start === undefined) return [];
    const found: [word: string, score: number][] = [];
    const collect = (node: TrieNode, word: string): void => {
      if (node.score !== undefined) found.push([word, node.score]);
      for (const [ch, child] of node.children) collect(child, word + ch);
    };
    collect(start, prefix);
    found.sort(([a, scoreA], [b, scoreB]) => scoreB - scoreA || (a < b ? -1 : a > b ? 1 : 0));
    return found.slice(0, k).map(([word]) => word);
  }

  #find(prefix: string): TrieNode | undefined {
    let node: TrieNode | undefined = this.#root;
    for (const ch of prefix) {
      node = node.children.get(ch);
      if (node === undefined) return undefined;
    }
    return node;
  }
}
