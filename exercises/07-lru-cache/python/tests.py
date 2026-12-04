from dojo import eq, run_tests, test, within
from solution import LruCache


def empty_cache() -> None:
    cache: LruCache[str, int] = LruCache(2)
    eq(cache.get("a"), None)
    eq(len(cache), 0)


def put_then_get() -> None:
    cache: LruCache[str, int] = LruCache(2)
    cache.put("a", 1)
    eq(cache.get("a"), 1)
    eq(len(cache), 1)


def put_updates() -> None:
    cache: LruCache[str, int] = LruCache(2)
    cache.put("a", 1)
    cache.put("a", 2)
    eq(cache.get("a"), 2)
    eq(len(cache), 1)


def evicts_lru() -> None:
    cache: LruCache[str, int] = LruCache(2)
    cache.put("a", 1)
    cache.put("b", 2)
    cache.put("c", 3)
    eq(cache.get("a"), None, "a")
    eq(cache.get("b"), 2, "b")
    eq(cache.get("c"), 3, "c")


def get_refreshes() -> None:
    cache: LruCache[str, int] = LruCache(2)
    cache.put("a", 1)
    cache.put("b", 2)
    cache.get("a")
    cache.put("c", 3)
    eq(cache.get("b"), None, "b")
    eq(cache.get("a"), 1, "a")
    eq(cache.get("c"), 3, "c")


def put_refreshes() -> None:
    cache: LruCache[str, int] = LruCache(2)
    cache.put("a", 1)
    cache.put("b", 2)
    cache.put("a", 10)
    cache.put("c", 3)
    eq(cache.get("b"), None, "b")
    eq(cache.get("a"), 10, "a")
    eq(cache.get("c"), 3, "c")


def capacity_one() -> None:
    cache: LruCache[str, int] = LruCache(1)
    cache.put("a", 1)
    cache.put("b", 2)
    eq(cache.get("a"), None, "a")
    eq(cache.get("b"), 2, "b")
    eq(len(cache), 1)


def size_bounded() -> None:
    cache: LruCache[int, str] = LruCache(3)
    for i in range(10):
        cache.put(i, f"v{i}")
        eq(len(cache), min(i + 1, 3), f"size after {i + 1} puts")
    for i in range(7):
        eq(cache.get(i), None, f"key {i}")
    for i in range(7, 10):
        eq(cache.get(i), f"v{i}", f"key {i}")


def missing_lookup() -> None:
    cache: LruCache[str, int] = LruCache(2)
    cache.put("a", 1)
    cache.put("b", 2)
    eq(cache.get("zzz"), None)
    eq(len(cache), 2)
    cache.put("c", 3)
    eq(cache.get("a"), None, "a is still the least recently used")
    eq(cache.get("b"), 2, "b")


def many_operations() -> None:
    cache: LruCache[int, int] = LruCache(20_000)

    def run() -> tuple[int, int]:
        state = 1
        hits = 0
        checksum = 0
        for i in range(200_000):
            state = (state * 48271) % 2147483647
            key = state % 30011
            if state % 2 == 0:
                cache.put(key, i)
            else:
                value = cache.get(key)
                if value is not None:
                    hits += 1
                    checksum = (checksum + value) % 1_000_000_007
        return hits, checksum

    hits, checksum = within(3000, "200,000 operations", run)
    eq(hits, 57839, "hits")
    eq(checksum, 975410796, "checksum")
    eq(len(cache), 20_000, "size")


test("get on an empty cache returns None", empty_cache)
test("put then get", put_then_get)
test("put updates an existing key", put_updates)
test("evicts the least recently used key", evicts_lru)
test("get refreshes a key", get_refreshes)
test("put refreshes a key", put_refreshes)
test("capacity 1", capacity_one)
test("size never exceeds capacity", size_bounded)
test("looking up a missing key changes nothing", missing_lookup)
test("200,000 operations on a 20,000-entry cache within 3 seconds", many_operations)

run_tests()
