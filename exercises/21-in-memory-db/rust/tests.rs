mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn rows(items: &[&str]) -> Vec<String> {
    items.iter().map(|s| s.to_string()).collect()
}

fn main() {
    let mut t = Suite::new();

    t.test("L1 get on an empty database is None", || {
        let db = InMemoryDb::new();
        eq(db.get(1, "user-1", "name"), None);
    });
    t.test("L1 set then get", || {
        let mut db = InMemoryDb::new();
        db.set(1, "user-1", "name", "ada");
        eq(db.get(2, "user-1", "name"), Some("ada"));
        eq_msg("other field", db.get(3, "user-1", "city"), None);
        eq_msg("other key", db.get(4, "user-2", "name"), None);
    });
    t.test("L1 set replaces a value", || {
        let mut db = InMemoryDb::new();
        db.set(1, "user-1", "name", "ada");
        db.set(2, "user-1", "name", "grace");
        eq(db.get(3, "user-1", "name"), Some("grace"));
    });
    t.test("L1 records are independent", || {
        let mut db = InMemoryDb::new();
        db.set(1, "user-1", "name", "ada");
        db.set(2, "user-2", "name", "grace");
        db.set(3, "user-1", "city", "london");
        eq_msg("user-1 name", db.get(4, "user-1", "name"), Some("ada"));
        eq_msg("user-2 name", db.get(5, "user-2", "name"), Some("grace"));
        eq_msg("user-2 city", db.get(6, "user-2", "city"), None);
    });
    t.test("L1 delete removes a field", || {
        let mut db = InMemoryDb::new();
        db.set(1, "user-1", "name", "ada");
        db.set(2, "user-1", "city", "london");
        eq_msg("first delete", db.delete(3, "user-1", "name"), true);
        eq_msg("name after delete", db.get(4, "user-1", "name"), None);
        eq_msg("city after delete", db.get(5, "user-1", "city"), Some("london"));
        eq_msg("second delete", db.delete(6, "user-1", "name"), false);
    });
    t.test("L1 delete of a missing key or field is false", || {
        let mut db = InMemoryDb::new();
        eq_msg("empty database", db.delete(1, "user-1", "name"), false);
        db.set(2, "user-1", "name", "ada");
        eq_msg("missing field", db.delete(3, "user-1", "city"), false);
        eq_msg("missing key", db.delete(4, "user-2", "name"), false);
        eq(db.get(5, "user-1", "name"), Some("ada"));
    });
    t.test("L1 a deleted field can be set again", || {
        let mut db = InMemoryDb::new();
        db.set(1, "user-1", "name", "ada");
        db.delete(2, "user-1", "name");
        db.set(3, "user-1", "name", "linus");
        eq(db.get(4, "user-1", "name"), Some("linus"));
    });

    t.test("L2 scan lists fields sorted by name", || {
        let mut db = InMemoryDb::new();
        db.set(1, "user-1", "name", "ada");
        db.set(2, "user-1", "city", "london");
        db.set(3, "user-1", "age", "36");
        eq(db.scan(4, "user-1"), rows(&["age(36)", "city(london)", "name(ada)"]));
    });
    t.test("L2 scan of a missing key is empty", || {
        let mut db = InMemoryDb::new();
        eq_msg("empty database", db.scan(1, "user-1"), rows(&[]));
        db.set(2, "user-1", "name", "ada");
        eq_msg("other key", db.scan(3, "user-2"), rows(&[]));
    });
    t.test("L2 scan reflects updates and deletes", || {
        let mut db = InMemoryDb::new();
        db.set(1, "order-7", "a", "1");
        db.set(2, "order-7", "b", "2");
        db.set(3, "order-7", "c", "3");
        db.set(4, "order-7", "b", "20");
        db.delete(5, "order-7", "a");
        eq_msg("after update and delete", db.scan(6, "order-7"), rows(&["b(20)", "c(3)"]));
        db.delete(7, "order-7", "b");
        db.delete(8, "order-7", "c");
        eq_msg("after deleting every field", db.scan(9, "order-7"), rows(&[]));
    });
    t.test("L2 scan_prefix filters by field name", || {
        let mut db = InMemoryDb::new();
        db.set(1, "user-1", "name", "ada");
        db.set(2, "user-1", "addr_zip", "e1");
        db.set(3, "user-1", "age", "36");
        db.set(4, "user-1", "addr_city", "london");
        db.set(5, "user-1", "a", "x");
        eq_msg("prefix addr_", db.scan_prefix(6, "user-1", "addr_"), rows(&["addr_city(london)", "addr_zip(e1)"]));
        eq_msg(
            "prefix a",
            db.scan_prefix(7, "user-1", "a"),
            rows(&["a(x)", "addr_city(london)", "addr_zip(e1)", "age(36)"]),
        );
        eq_msg("whole field name", db.scan_prefix(8, "user-1", "age"), rows(&["age(36)"]));
        eq_msg("no match", db.scan_prefix(9, "user-1", "zz"), rows(&[]));
    });
    t.test("L2 scan_prefix with an empty prefix lists every field", || {
        let mut db = InMemoryDb::new();
        db.set(1, "user-1", "name", "ada");
        db.set(2, "user-1", "city", "london");
        eq(db.scan_prefix(3, "user-1", ""), rows(&["city(london)", "name(ada)"]));
        eq_msg("missing key", db.scan_prefix(4, "user-2", ""), rows(&[]));
    });

    t.test("L3 a field with a TTL expires", || {
        let mut db = InMemoryDb::new();
        db.set_with_ttl(10, "session-1", "token", "abc", 5);
        eq_msg("at 11", db.get(11, "session-1", "token"), Some("abc"));
        eq_msg("at 14", db.get(14, "session-1", "token"), Some("abc"));
        eq_msg("at 15", db.get(15, "session-1", "token"), None);
    });
    t.test("L3 expired fields are left out of scans", || {
        let mut db = InMemoryDb::new();
        db.set(1, "session-1", "user", "ada");
        db.set_with_ttl(2, "session-1", "token", "abc", 10);
        db.set_with_ttl(3, "session-1", "theme", "dark", 20);
        eq_msg("at 4", db.scan(4, "session-1"), rows(&["theme(dark)", "token(abc)", "user(ada)"]));
        eq_msg("at 12", db.scan(12, "session-1"), rows(&["theme(dark)", "user(ada)"]));
        eq_msg("prefix t at 13", db.scan_prefix(13, "session-1", "t"), rows(&["theme(dark)"]));
        eq_msg("prefix t at 23", db.scan_prefix(23, "session-1", "t"), rows(&[]));
    });
    t.test("L3 delete of an expired field is false", || {
        let mut db = InMemoryDb::new();
        db.set_with_ttl(1, "session-1", "token", "abc", 3);
        db.set_with_ttl(2, "session-1", "nonce", "xyz", 10);
        eq_msg("expired", db.delete(4, "session-1", "token"), false);
        eq_msg("live", db.delete(5, "session-1", "nonce"), true);
        eq_msg("after delete", db.get(6, "session-1", "nonce"), None);
    });
    t.test("L3 set removes the TTL", || {
        let mut db = InMemoryDb::new();
        db.set_with_ttl(1, "session-1", "token", "abc", 5);
        db.set(2, "session-1", "token", "def");
        eq(db.get(100, "session-1", "token"), Some("def"));
    });
    t.test("L3 set_with_ttl replaces the value and the TTL", || {
        let mut db = InMemoryDb::new();
        db.set(1, "session-1", "token", "abc");
        db.set_with_ttl(2, "session-1", "token", "def", 10);
        eq_msg("at 11", db.get(11, "session-1", "token"), Some("def"));
        eq_msg("at 12", db.get(12, "session-1", "token"), None);
        db.set_with_ttl(20, "session-1", "token", "ghi", 5);
        db.set_with_ttl(23, "session-1", "token", "jkl", 5);
        eq_msg("at 26", db.get(26, "session-1", "token"), Some("jkl"));
        eq_msg("at 28", db.get(28, "session-1", "token"), None);
    });
    t.test("L3 an expired field can be set again", || {
        let mut db = InMemoryDb::new();
        db.set_with_ttl(1, "session-1", "token", "abc", 2);
        eq_msg("expired", db.get(3, "session-1", "token"), None);
        db.set(4, "session-1", "token", "def");
        eq_msg("set again", db.get(5, "session-1", "token"), Some("def"));
        eq(db.scan(6, "session-1"), rows(&["token(def)"]));
    });

    t.test("L4 backup counts records with a live field", || {
        let mut db = InMemoryDb::new();
        eq_msg("empty database", db.backup(1), 0);
        db.set(2, "user-1", "name", "ada");
        db.set(3, "user-2", "name", "grace");
        db.set_with_ttl(4, "user-3", "token", "abc", 5);
        db.delete(5, "user-2", "name");
        eq_msg("user-1 and user-3", db.backup(6), 2);
        eq_msg("user-3 has expired", db.backup(9), 1);
    });
    t.test("L4 restore brings back the snapshot", || {
        let mut db = InMemoryDb::new();
        db.set(1, "user-1", "name", "ada");
        db.set(2, "user-1", "city", "london");
        db.backup(3);
        db.set(4, "user-1", "name", "grace");
        db.delete(5, "user-1", "city");
        db.set(6, "user-2", "name", "linus");
        db.restore(7, 3);
        eq_msg("user-1", db.scan(8, "user-1"), rows(&["city(london)", "name(ada)"]));
        eq_msg("user-2 did not exist yet", db.get(9, "user-2", "name"), None);
    });
    t.test("L4 restore picks the latest backup at or before the given time", || {
        let mut db = InMemoryDb::new();
        db.set(1, "cart-1", "item", "pizza");
        db.backup(2);
        db.set(3, "cart-1", "item", "noodles");
        db.backup(4);
        db.set(5, "cart-1", "item", "soup");
        db.restore(6, 3);
        eq_msg("restore(6, 3)", db.get(7, "cart-1", "item"), Some("pizza"));
        db.restore(8, 4);
        eq_msg("restore(8, 4)", db.get(9, "cart-1", "item"), Some("noodles"));
        db.restore(10, 2);
        eq_msg("restore(10, 2)", db.get(11, "cart-1", "item"), Some("pizza"));
        db.restore(12, 11);
        eq_msg("restore(12, 11)", db.get(13, "cart-1", "item"), Some("noodles"));
    });
    t.test("L4 restore keeps the remaining TTL", || {
        let mut db = InMemoryDb::new();
        db.set_with_ttl(10, "session-1", "token", "abc", 20);
        eq_msg("backup", db.backup(15), 1);
        eq_msg("expired before the restore", db.get(35, "session-1", "token"), None);
        db.restore(40, 15);
        eq_msg("at 54", db.get(54, "session-1", "token"), Some("abc"));
        eq_msg("at 55", db.get(55, "session-1", "token"), None);
    });
    t.test("L4 restore leaves out fields that had expired at backup time", || {
        let mut db = InMemoryDb::new();
        db.set_with_ttl(1, "session-1", "token", "abc", 2);
        db.set(2, "session-1", "user", "ada");
        eq_msg("backup", db.backup(5), 1);
        db.restore(6, 5);
        eq_msg("expired token", db.get(7, "session-1", "token"), None);
        eq_msg("scan", db.scan(8, "session-1"), rows(&["user(ada)"]));
        eq_msg("no TTL after restore", db.get(1000, "session-1", "user"), Some("ada"));
    });
    t.test("L4 later writes don't change a backup", || {
        let mut db = InMemoryDb::new();
        db.set(1, "cart-1", "item", "pizza");
        db.backup(2);
        db.set(3, "cart-1", "item", "noodles");
        db.restore(4, 2);
        db.set(5, "cart-1", "item", "soup");
        db.set(6, "cart-1", "drink", "tea");
        db.restore(7, 2);
        eq(db.scan(8, "cart-1"), rows(&["item(pizza)"]));
    });
    t.test("L4 each restore counts the TTL from its own time", || {
        let mut db = InMemoryDb::new();
        db.set_with_ttl(1, "session-1", "token", "abc", 10);
        db.backup(4);
        db.restore(20, 4);
        eq_msg("first restore at 26", db.get(26, "session-1", "token"), Some("abc"));
        eq_msg("first restore at 27", db.get(27, "session-1", "token"), None);
        db.restore(50, 4);
        eq_msg("second restore at 56", db.get(56, "session-1", "token"), Some("abc"));
        eq_msg("second restore at 57", db.get(57, "session-1", "token"), None);
    });

    t.test("L4 100,000 mixed operations within 2 seconds", || {
        let mut db = InMemoryDb::new();
        let totals = within(2000, "100,000 operations", || {
            let mut state: i64 = 1;
            let (mut hits, mut deleted, mut scanned, mut chars, mut backed_up) = (0, 0, 0, 0, 0);
            for ts in 1..=100_000i64 {
                state = state * 48_271 % 2_147_483_647;
                let key = format!("k{}", state % 2000);
                let field = format!("f{}", state / 2000 % 50);
                let op = state / 100_000 % 20;
                if ts % 10_000 == 0 {
                    backed_up += db.backup(ts);
                } else if ts == 55_555 {
                    db.restore(ts, 35_000);
                } else if ts == 88_888 {
                    db.restore(ts, 70_000);
                } else if op < 8 {
                    db.set(ts, &key, &field, &format!("v{ts}"));
                } else if op < 11 {
                    db.set_with_ttl(ts, &key, &field, &format!("t{ts}"), 1 + state % 3000);
                } else if op < 15 {
                    if let Some(value) = db.get(ts, &key, &field) {
                        hits += 1;
                        chars += value.len();
                    }
                } else if op < 17 {
                    if db.delete(ts, &key, &field) {
                        deleted += 1;
                    }
                } else {
                    let found = if op < 19 { db.scan(ts, &key) } else { db.scan_prefix(ts, &key, "f1") };
                    scanned += found.len();
                    chars += found.iter().map(|row| row.len()).sum::<usize>();
                }
            }
            (hits, deleted, scanned, chars, backed_up)
        });
        eq_msg("hits, deleted, scanned rows, characters, backed up records", totals, (2546, 1250, 72238, 776372, 19722));
    });

    t.run();
}
