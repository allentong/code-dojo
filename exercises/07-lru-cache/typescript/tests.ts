import { eq, run, test, within } from "./dojo.js";
import { LruCache } from "./solution.js";

test("get on an empty cache is undefined", () => {
  const cache = new LruCache<string, number>(2);
  eq(cache.get("a"), undefined);
  eq(cache.size, 0);
});
test("put then get", () => {
  const cache = new LruCache<string, number>(2);
  cache.put("a", 1);
  eq(cache.get("a"), 1);
  eq(cache.size, 1);
});
test("put updates an existing key", () => {
  const cache = new LruCache<string, number>(2);
  cache.put("a", 1);
  cache.put("a", 2);
  eq(cache.get("a"), 2);
  eq(cache.size, 1);
});
test("evicts the least recently used key", () => {
  const cache = new LruCache<string, number>(2);
  cache.put("a", 1);
  cache.put("b", 2);
  cache.put("c", 3);
  eq(cache.get("a"), undefined, "a");
  eq(cache.get("b"), 2, "b");
  eq(cache.get("c"), 3, "c");
});
test("get refreshes a key", () => {
  const cache = new LruCache<string, number>(2);
  cache.put("a", 1);
  cache.put("b", 2);
  cache.get("a");
  cache.put("c", 3);
  eq(cache.get("b"), undefined, "b");
  eq(cache.get("a"), 1, "a");
  eq(cache.get("c"), 3, "c");
});
test("put refreshes a key", () => {
  const cache = new LruCache<string, number>(2);
  cache.put("a", 1);
  cache.put("b", 2);
  cache.put("a", 10);
  cache.put("c", 3);
  eq(cache.get("b"), undefined, "b");
  eq(cache.get("a"), 10, "a");
  eq(cache.get("c"), 3, "c");
});
test("capacity 1", () => {
  const cache = new LruCache<string, number>(1);
  cache.put("a", 1);
  cache.put("b", 2);
  eq(cache.get("a"), undefined, "a");
  eq(cache.get("b"), 2, "b");
  eq(cache.size, 1);
});
test("size never exceeds capacity", () => {
  const cache = new LruCache<number, string>(3);
  for (let i = 0; i < 10; i++) {
    cache.put(i, `v${i}`);
    eq(cache.size, Math.min(i + 1, 3), `size after ${i + 1} puts`);
  }
  for (let i = 0; i < 7; i++) eq(cache.get(i), undefined, `key ${i}`);
  for (let i = 7; i < 10; i++) eq(cache.get(i), `v${i}`, `key ${i}`);
});
test("looking up a missing key changes nothing", () => {
  const cache = new LruCache<string, number>(2);
  cache.put("a", 1);
  cache.put("b", 2);
  eq(cache.get("zzz"), undefined);
  eq(cache.size, 2);
  cache.put("c", 3);
  eq(cache.get("a"), undefined, "a is still the least recently used");
  eq(cache.get("b"), 2, "b");
});
test("200,000 operations on a 20,000-entry cache within 3 seconds", () => {
  const cache = new LruCache<number, number>(20_000);
  const { hits, checksum } = within(3000, "200,000 operations", () => {
    let state = 1;
    let hits = 0;
    let checksum = 0;
    for (let i = 0; i < 200_000; i++) {
      state = (state * 48271) % 2147483647;
      const key = state % 30011;
      if (state % 2 === 0) {
        cache.put(key, i);
      } else {
        const value = cache.get(key);
        if (value !== undefined) {
          hits++;
          checksum = (checksum + value) % 1_000_000_007;
        }
      }
    }
    return { hits, checksum };
  });
  eq(hits, 57839, "hits");
  eq(checksum, 975410796, "checksum");
  eq(cache.size, 20_000, "size");
});

await run();
