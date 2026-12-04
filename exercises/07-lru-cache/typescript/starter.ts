// A fixed-capacity cache that evicts the least recently used key.
export class LruCache<K, V> {
  // TODO: add your fields.

  // `capacity` is at least 1.
  constructor(capacity: number) {
    // TODO: set up your fields.
  }

  // Return the value for `key` (undefined if absent) and mark `key` as most recently used.
  get(key: K): V | undefined {
    throw new Error("TODO: implement get");
  }

  // Insert or update `key` and mark it as most recently used. If the cache now
  // holds more than `capacity` entries, evict the least recently used one.
  put(key: K, value: V): void {
    throw new Error("TODO: implement put");
  }

  // How many entries the cache holds.
  get size(): number {
    throw new Error("TODO: implement size");
  }
}
