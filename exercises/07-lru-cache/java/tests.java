public class Main extends Dojo {
    public static void main(String[] args) {
        test("get on an empty cache misses", () -> {
            var cache = new LruCache<String, Integer>(2);
            eq(cache.get("a"), null);
            eq(cache.size(), 0);
        });
        test("put then get", () -> {
            var cache = new LruCache<String, Integer>(2);
            cache.put("a", 1);
            eq(cache.get("a"), 1);
            eq(cache.size(), 1);
        });
        test("put updates an existing key", () -> {
            var cache = new LruCache<String, Integer>(2);
            cache.put("a", 1);
            cache.put("a", 2);
            eq(cache.get("a"), 2);
            eq(cache.size(), 1);
        });
        test("evicts the least recently used key", () -> {
            var cache = new LruCache<String, Integer>(2);
            cache.put("a", 1);
            cache.put("b", 2);
            cache.put("c", 3);
            eq("get(a)", cache.get("a"), null);
            eq("get(b)", cache.get("b"), 2);
            eq("get(c)", cache.get("c"), 3);
            eq(cache.size(), 2);
        });
        test("get refreshes recency", () -> {
            var cache = new LruCache<String, Integer>(2);
            cache.put("a", 1);
            cache.put("b", 2);
            cache.get("a");
            cache.put("c", 3);
            eq("get(b)", cache.get("b"), null);
            eq("get(a)", cache.get("a"), 1);
            eq("get(c)", cache.get("c"), 3);
        });
        test("put refreshes recency", () -> {
            var cache = new LruCache<String, Integer>(2);
            cache.put("a", 1);
            cache.put("b", 2);
            cache.put("a", 10);
            cache.put("c", 3);
            eq("get(b)", cache.get("b"), null);
            eq("get(a)", cache.get("a"), 10);
            eq("get(c)", cache.get("c"), 3);
        });
        test("capacity 1 keeps only the latest key", () -> {
            var cache = new LruCache<String, Integer>(1);
            cache.put("a", 1);
            cache.put("b", 2);
            eq("get(a)", cache.get("a"), null);
            eq("get(b)", cache.get("b"), 2);
            eq(cache.size(), 1);
        });
        test("size never exceeds capacity", () -> {
            var cache = new LruCache<Integer, String>(3);
            for (int i = 0; i < 10; i++) {
                cache.put(i, "v" + i);
                check(cache.size() <= 3, "size " + cache.size() + " after " + (i + 1) + " puts");
            }
            eq(cache.size(), 3);
            for (int i = 0; i < 7; i++) {
                eq("get(" + i + ")", cache.get(i), null);
            }
            for (int i = 7; i < 10; i++) {
                eq("get(" + i + ")", cache.get(i), "v" + i);
            }
        });
        test("missing key lookups change nothing", () -> {
            var cache = new LruCache<String, Integer>(2);
            cache.put("a", 1);
            cache.put("b", 2);
            eq(cache.get("x"), null);
            eq(cache.size(), 2);
            cache.put("c", 3);
            eq("get(a)", cache.get("a"), null);
            eq("get(b)", cache.get("b"), 2);
            eq("get(c)", cache.get("c"), 3);
        });
        test("200,000 operations on a 20,000-entry cache within 3 s", () -> {
            var cache = new LruCache<Integer, Integer>(20_000);
            long[] hits = {0};
            long[] checksum = {0};
            within(3000, "200,000 operations", () -> {
                long state = 1;
                for (int i = 0; i < 200_000; i++) {
                    state = state * 48271 % 2147483647;
                    int k = (int) (state % 30011);
                    if (state % 2 == 0) {
                        cache.put(k, i);
                    } else {
                        Integer v = cache.get(k);
                        if (v != null) {
                            hits[0]++;
                            checksum[0] = (checksum[0] + v) % 1_000_000_007;
                        }
                    }
                }
            });
            eq("hits", hits[0], 57839L);
            eq("checksum", checksum[0], 975410796L);
            eq("size", cache.size(), 20_000);
        });
        runTests();
    }
}
