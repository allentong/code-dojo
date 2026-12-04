mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn main() {
    let mut t = Suite::new();
    t.test("get on an empty cache returns None", || {
        let mut cache: LruCache<&str, i32> = LruCache::new(2);
        eq(cache.get(&"a"), None);
        eq(cache.len(), 0);
    });
    t.test("put then get", || {
        let mut cache = LruCache::new(2);
        cache.put("a", 1);
        eq(cache.get(&"a"), Some(&1));
        eq(cache.len(), 1);
    });
    t.test("put updates an existing key", || {
        let mut cache = LruCache::new(2);
        cache.put("a", 1);
        cache.put("a", 2);
        eq(cache.get(&"a"), Some(&2));
        eq(cache.len(), 1);
    });
    t.test("evicts the least recently used key", || {
        let mut cache = LruCache::new(2);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        eq_msg("a", cache.get(&"a"), None);
        eq_msg("b", cache.get(&"b"), Some(&2));
        eq_msg("c", cache.get(&"c"), Some(&3));
        eq(cache.len(), 2);
    });
    t.test("get refreshes recency", || {
        let mut cache = LruCache::new(2);
        cache.put("a", 1);
        cache.put("b", 2);
        eq_msg("a", cache.get(&"a"), Some(&1));
        cache.put("c", 3);
        eq_msg("b", cache.get(&"b"), None);
        eq_msg("a", cache.get(&"a"), Some(&1));
        eq_msg("c", cache.get(&"c"), Some(&3));
    });
    t.test("put refreshes recency", || {
        let mut cache = LruCache::new(2);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("a", 10);
        cache.put("c", 3);
        eq_msg("b", cache.get(&"b"), None);
        eq_msg("a", cache.get(&"a"), Some(&10));
        eq_msg("c", cache.get(&"c"), Some(&3));
        eq(cache.len(), 2);
    });
    t.test("capacity 1", || {
        let mut cache = LruCache::new(1);
        cache.put("a", 1);
        cache.put("b", 2);
        eq_msg("a", cache.get(&"a"), None);
        eq_msg("b", cache.get(&"b"), Some(&2));
        cache.put("b", 3);
        eq_msg("b updated", cache.get(&"b"), Some(&3));
        eq(cache.len(), 1);
    });
    t.test("size never exceeds capacity", || {
        let mut cache = LruCache::new(3);
        for k in 0..10 {
            cache.put(k, k * 100);
            check(cache.len() <= 3, &format!("len is {} after {} puts", cache.len(), k + 1));
        }
        eq(cache.len(), 3);
        for k in 0..7 {
            eq_msg(&format!("key {k}"), cache.get(&k), None);
        }
        for k in 7..10 {
            eq_msg(&format!("key {k}"), cache.get(&k), Some(&(k * 100)));
        }
    });
    t.test("missing key lookups don't change anything", || {
        let mut cache = LruCache::new(2);
        cache.put("a", 1);
        cache.put("b", 2);
        eq_msg("z", cache.get(&"z"), None);
        eq(cache.len(), 2);
        // "a" is still the least recently used, so it is the one evicted.
        cache.put("c", 3);
        eq_msg("a", cache.get(&"a"), None);
        eq_msg("b", cache.get(&"b"), Some(&2));
        eq_msg("c", cache.get(&"c"), Some(&3));
    });
    t.test("200,000 operations on a 20,000-entry cache", || {
        let mut cache: LruCache<u64, u64> = LruCache::new(20_000);
        let (mut state, mut hits, mut checksum) = (1u64, 0u64, 0u64);
        within(3000, "200,000 operations", || {
            for i in 0..200_000u64 {
                state = state * 48_271 % 2_147_483_647;
                let k = state % 30_011;
                if state % 2 == 0 {
                    cache.put(k, i);
                } else if let Some(&v) = cache.get(&k) {
                    hits += 1;
                    checksum = (checksum + v) % 1_000_000_007;
                }
            }
        });
        eq_msg("hits", hits, 57_839);
        eq_msg("checksum", checksum, 975_410_796);
        eq_msg("len", cache.len(), 20_000);
    });
    t.run();
}
