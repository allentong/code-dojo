from dojo import eq, run_tests, test, within
from solution import InMemoryDb


def get_on_empty() -> None:
    db = InMemoryDb()
    eq(db.get(1, "user-1", "name"), None)


def set_then_get() -> None:
    db = InMemoryDb()
    db.set(1, "user-1", "name", "ada")
    eq(db.get(2, "user-1", "name"), "ada")
    eq(db.get(3, "user-1", "city"), None, "other field")
    eq(db.get(4, "user-2", "name"), None, "other key")


def set_replaces() -> None:
    db = InMemoryDb()
    db.set(1, "user-1", "name", "ada")
    db.set(2, "user-1", "name", "grace")
    eq(db.get(3, "user-1", "name"), "grace")


def records_independent() -> None:
    db = InMemoryDb()
    db.set(1, "user-1", "name", "ada")
    db.set(2, "user-2", "name", "grace")
    db.set(3, "user-1", "city", "london")
    eq(db.get(4, "user-1", "name"), "ada", "user-1 name")
    eq(db.get(5, "user-2", "name"), "grace", "user-2 name")
    eq(db.get(6, "user-2", "city"), None, "user-2 city")


def delete_removes() -> None:
    db = InMemoryDb()
    db.set(1, "user-1", "name", "ada")
    db.set(2, "user-1", "city", "london")
    eq(db.delete(3, "user-1", "name"), True, "first delete")
    eq(db.get(4, "user-1", "name"), None, "name after delete")
    eq(db.get(5, "user-1", "city"), "london", "city after delete")
    eq(db.delete(6, "user-1", "name"), False, "second delete")


def delete_missing() -> None:
    db = InMemoryDb()
    eq(db.delete(1, "user-1", "name"), False, "empty database")
    db.set(2, "user-1", "name", "ada")
    eq(db.delete(3, "user-1", "city"), False, "missing field")
    eq(db.delete(4, "user-2", "name"), False, "missing key")
    eq(db.get(5, "user-1", "name"), "ada")


def set_after_delete() -> None:
    db = InMemoryDb()
    db.set(1, "user-1", "name", "ada")
    db.delete(2, "user-1", "name")
    db.set(3, "user-1", "name", "linus")
    eq(db.get(4, "user-1", "name"), "linus")


def scan_sorted() -> None:
    db = InMemoryDb()
    db.set(1, "user-1", "name", "ada")
    db.set(2, "user-1", "city", "london")
    db.set(3, "user-1", "age", "36")
    eq(db.scan(4, "user-1"), ["age(36)", "city(london)", "name(ada)"])


def scan_missing() -> None:
    db = InMemoryDb()
    eq(db.scan(1, "user-1"), [], "empty database")
    db.set(2, "user-1", "name", "ada")
    eq(db.scan(3, "user-2"), [], "other key")


def scan_updates_and_deletes() -> None:
    db = InMemoryDb()
    db.set(1, "order-7", "a", "1")
    db.set(2, "order-7", "b", "2")
    db.set(3, "order-7", "c", "3")
    db.set(4, "order-7", "b", "20")
    db.delete(5, "order-7", "a")
    eq(db.scan(6, "order-7"), ["b(20)", "c(3)"], "after update and delete")
    db.delete(7, "order-7", "b")
    db.delete(8, "order-7", "c")
    eq(db.scan(9, "order-7"), [], "after deleting every field")


def scan_prefix_filters() -> None:
    db = InMemoryDb()
    db.set(1, "user-1", "name", "ada")
    db.set(2, "user-1", "addr_zip", "e1")
    db.set(3, "user-1", "age", "36")
    db.set(4, "user-1", "addr_city", "london")
    db.set(5, "user-1", "a", "x")
    eq(db.scan_prefix(6, "user-1", "addr_"), ["addr_city(london)", "addr_zip(e1)"], "prefix addr_")
    eq(db.scan_prefix(7, "user-1", "a"), ["a(x)", "addr_city(london)", "addr_zip(e1)", "age(36)"], "prefix a")
    eq(db.scan_prefix(8, "user-1", "age"), ["age(36)"], "whole field name")
    eq(db.scan_prefix(9, "user-1", "zz"), [], "no match")


def scan_prefix_empty() -> None:
    db = InMemoryDb()
    db.set(1, "user-1", "name", "ada")
    db.set(2, "user-1", "city", "london")
    eq(db.scan_prefix(3, "user-1", ""), ["city(london)", "name(ada)"])
    eq(db.scan_prefix(4, "user-2", ""), [], "missing key")


def ttl_expires() -> None:
    db = InMemoryDb()
    db.set_with_ttl(10, "session-1", "token", "abc", 5)
    eq(db.get(11, "session-1", "token"), "abc", "at 11")
    eq(db.get(14, "session-1", "token"), "abc", "at 14")
    eq(db.get(15, "session-1", "token"), None, "at 15")


def ttl_scans() -> None:
    db = InMemoryDb()
    db.set(1, "session-1", "user", "ada")
    db.set_with_ttl(2, "session-1", "token", "abc", 10)
    db.set_with_ttl(3, "session-1", "theme", "dark", 20)
    eq(db.scan(4, "session-1"), ["theme(dark)", "token(abc)", "user(ada)"], "at 4")
    eq(db.scan(12, "session-1"), ["theme(dark)", "user(ada)"], "at 12")
    eq(db.scan_prefix(13, "session-1", "t"), ["theme(dark)"], "prefix t at 13")
    eq(db.scan_prefix(23, "session-1", "t"), [], "prefix t at 23")


def ttl_delete() -> None:
    db = InMemoryDb()
    db.set_with_ttl(1, "session-1", "token", "abc", 3)
    db.set_with_ttl(2, "session-1", "nonce", "xyz", 10)
    eq(db.delete(4, "session-1", "token"), False, "expired")
    eq(db.delete(5, "session-1", "nonce"), True, "live")
    eq(db.get(6, "session-1", "nonce"), None, "after delete")


def set_removes_ttl() -> None:
    db = InMemoryDb()
    db.set_with_ttl(1, "session-1", "token", "abc", 5)
    db.set(2, "session-1", "token", "def")
    eq(db.get(100, "session-1", "token"), "def")


def ttl_replaced() -> None:
    db = InMemoryDb()
    db.set(1, "session-1", "token", "abc")
    db.set_with_ttl(2, "session-1", "token", "def", 10)
    eq(db.get(11, "session-1", "token"), "def", "at 11")
    eq(db.get(12, "session-1", "token"), None, "at 12")
    db.set_with_ttl(20, "session-1", "token", "ghi", 5)
    db.set_with_ttl(23, "session-1", "token", "jkl", 5)
    eq(db.get(26, "session-1", "token"), "jkl", "at 26")
    eq(db.get(28, "session-1", "token"), None, "at 28")


def set_after_expiry() -> None:
    db = InMemoryDb()
    db.set_with_ttl(1, "session-1", "token", "abc", 2)
    eq(db.get(3, "session-1", "token"), None, "expired")
    db.set(4, "session-1", "token", "def")
    eq(db.get(5, "session-1", "token"), "def", "set again")
    eq(db.scan(6, "session-1"), ["token(def)"])


def backup_counts() -> None:
    db = InMemoryDb()
    eq(db.backup(1), 0, "empty database")
    db.set(2, "user-1", "name", "ada")
    db.set(3, "user-2", "name", "grace")
    db.set_with_ttl(4, "user-3", "token", "abc", 5)
    db.delete(5, "user-2", "name")
    eq(db.backup(6), 2, "user-1 and user-3")
    eq(db.backup(9), 1, "user-3 has expired")


def restore_snapshot() -> None:
    db = InMemoryDb()
    db.set(1, "user-1", "name", "ada")
    db.set(2, "user-1", "city", "london")
    db.backup(3)
    db.set(4, "user-1", "name", "grace")
    db.delete(5, "user-1", "city")
    db.set(6, "user-2", "name", "linus")
    db.restore(7, 3)
    eq(db.scan(8, "user-1"), ["city(london)", "name(ada)"], "user-1")
    eq(db.get(9, "user-2", "name"), None, "user-2 did not exist yet")


def restore_latest() -> None:
    db = InMemoryDb()
    db.set(1, "cart-1", "item", "pizza")
    db.backup(2)
    db.set(3, "cart-1", "item", "noodles")
    db.backup(4)
    db.set(5, "cart-1", "item", "soup")
    db.restore(6, 3)
    eq(db.get(7, "cart-1", "item"), "pizza", "restore(6, 3)")
    db.restore(8, 4)
    eq(db.get(9, "cart-1", "item"), "noodles", "restore(8, 4)")
    db.restore(10, 2)
    eq(db.get(11, "cart-1", "item"), "pizza", "restore(10, 2)")
    db.restore(12, 11)
    eq(db.get(13, "cart-1", "item"), "noodles", "restore(12, 11)")


def restore_remaining_ttl() -> None:
    db = InMemoryDb()
    db.set_with_ttl(10, "session-1", "token", "abc", 20)
    eq(db.backup(15), 1, "backup")
    eq(db.get(35, "session-1", "token"), None, "expired before the restore")
    db.restore(40, 15)
    eq(db.get(54, "session-1", "token"), "abc", "at 54")
    eq(db.get(55, "session-1", "token"), None, "at 55")


def restore_drops_expired() -> None:
    db = InMemoryDb()
    db.set_with_ttl(1, "session-1", "token", "abc", 2)
    db.set(2, "session-1", "user", "ada")
    eq(db.backup(5), 1, "backup")
    db.restore(6, 5)
    eq(db.get(7, "session-1", "token"), None, "expired token")
    eq(db.scan(8, "session-1"), ["user(ada)"], "scan")
    eq(db.get(1000, "session-1", "user"), "ada", "no TTL after restore")


def backup_unchanged() -> None:
    db = InMemoryDb()
    db.set(1, "cart-1", "item", "pizza")
    db.backup(2)
    db.set(3, "cart-1", "item", "noodles")
    db.restore(4, 2)
    db.set(5, "cart-1", "item", "soup")
    db.set(6, "cart-1", "drink", "tea")
    db.restore(7, 2)
    eq(db.scan(8, "cart-1"), ["item(pizza)"])


def restore_ttl_each_time() -> None:
    db = InMemoryDb()
    db.set_with_ttl(1, "session-1", "token", "abc", 10)
    db.backup(4)
    db.restore(20, 4)
    eq(db.get(26, "session-1", "token"), "abc", "first restore at 26")
    eq(db.get(27, "session-1", "token"), None, "first restore at 27")
    db.restore(50, 4)
    eq(db.get(56, "session-1", "token"), "abc", "second restore at 56")
    eq(db.get(57, "session-1", "token"), None, "second restore at 57")


def workload(db: InMemoryDb) -> list[int]:
    """Seeded mix of every operation: [hits, deleted, scanned rows, characters, backed up records]."""
    state = 1
    hits = deleted = scanned = chars = backed_up = 0
    for ts in range(1, 100_001):
        state = state * 48271 % 2147483647
        key = f"k{state % 2000}"
        field = f"f{state // 2000 % 50}"
        op = state // 100_000 % 20
        if ts % 10_000 == 0:
            backed_up += db.backup(ts)
        elif ts == 55_555:
            db.restore(ts, 35_000)
        elif ts == 88_888:
            db.restore(ts, 70_000)
        elif op < 8:
            db.set(ts, key, field, f"v{ts}")
        elif op < 11:
            db.set_with_ttl(ts, key, field, f"t{ts}", 1 + state % 3000)
        elif op < 15:
            value = db.get(ts, key, field)
            if value is not None:
                hits += 1
                chars += len(value)
        elif op < 17:
            if db.delete(ts, key, field):
                deleted += 1
        else:
            rows = db.scan(ts, key) if op < 19 else db.scan_prefix(ts, key, "f1")
            scanned += len(rows)
            chars += sum(len(row) for row in rows)
    return [hits, deleted, scanned, chars, backed_up]


def mixed_operations() -> None:
    totals = within(2000, "100,000 operations", lambda: workload(InMemoryDb()))
    eq(totals, [2546, 1250, 72238, 776372, 19722], "hits, deleted, scanned rows, characters, backed up records")


test("L1 get on an empty database is None", get_on_empty)
test("L1 set then get", set_then_get)
test("L1 set replaces a value", set_replaces)
test("L1 records are independent", records_independent)
test("L1 delete removes a field", delete_removes)
test("L1 delete of a missing key or field is false", delete_missing)
test("L1 a deleted field can be set again", set_after_delete)
test("L2 scan lists fields sorted by name", scan_sorted)
test("L2 scan of a missing key is empty", scan_missing)
test("L2 scan reflects updates and deletes", scan_updates_and_deletes)
test("L2 scan_prefix filters by field name", scan_prefix_filters)
test("L2 scan_prefix with an empty prefix lists every field", scan_prefix_empty)
test("L3 a field with a TTL expires", ttl_expires)
test("L3 expired fields are left out of scans", ttl_scans)
test("L3 delete of an expired field is false", ttl_delete)
test("L3 set removes the TTL", set_removes_ttl)
test("L3 set_with_ttl replaces the value and the TTL", ttl_replaced)
test("L3 an expired field can be set again", set_after_expiry)
test("L4 backup counts records with a live field", backup_counts)
test("L4 restore brings back the snapshot", restore_snapshot)
test("L4 restore picks the latest backup at or before the given time", restore_latest)
test("L4 restore keeps the remaining TTL", restore_remaining_ttl)
test("L4 restore leaves out fields that had expired at backup time", restore_drops_expired)
test("L4 later writes don't change a backup", backup_unchanged)
test("L4 each restore counts the TTL from its own time", restore_ttl_each_time)
test("L4 100,000 mixed operations within 2 seconds", mixed_operations)

run_tests()
