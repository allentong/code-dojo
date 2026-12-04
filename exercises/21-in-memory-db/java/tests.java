import java.util.List;
import java.util.Optional;

public class Main extends Dojo {
    public static void main(String[] args) {
        test("L1 get on an empty database is empty", () -> {
            var db = new InMemoryDb();
            eq(db.get(1, "user-1", "name"), Optional.empty());
        });
        test("L1 set then get", () -> {
            var db = new InMemoryDb();
            db.set(1, "user-1", "name", "ada");
            eq(db.get(2, "user-1", "name"), Optional.of("ada"));
            eq("other field", db.get(3, "user-1", "city"), Optional.empty());
            eq("other key", db.get(4, "user-2", "name"), Optional.empty());
        });
        test("L1 set replaces a value", () -> {
            var db = new InMemoryDb();
            db.set(1, "user-1", "name", "ada");
            db.set(2, "user-1", "name", "grace");
            eq(db.get(3, "user-1", "name"), Optional.of("grace"));
        });
        test("L1 records are independent", () -> {
            var db = new InMemoryDb();
            db.set(1, "user-1", "name", "ada");
            db.set(2, "user-2", "name", "grace");
            db.set(3, "user-1", "city", "london");
            eq("user-1 name", db.get(4, "user-1", "name"), Optional.of("ada"));
            eq("user-2 name", db.get(5, "user-2", "name"), Optional.of("grace"));
            eq("user-2 city", db.get(6, "user-2", "city"), Optional.empty());
        });
        test("L1 delete removes a field", () -> {
            var db = new InMemoryDb();
            db.set(1, "user-1", "name", "ada");
            db.set(2, "user-1", "city", "london");
            eq("first delete", db.delete(3, "user-1", "name"), true);
            eq("name after delete", db.get(4, "user-1", "name"), Optional.empty());
            eq("city after delete", db.get(5, "user-1", "city"), Optional.of("london"));
            eq("second delete", db.delete(6, "user-1", "name"), false);
        });
        test("L1 delete of a missing key or field is false", () -> {
            var db = new InMemoryDb();
            eq("empty database", db.delete(1, "user-1", "name"), false);
            db.set(2, "user-1", "name", "ada");
            eq("missing field", db.delete(3, "user-1", "city"), false);
            eq("missing key", db.delete(4, "user-2", "name"), false);
            eq(db.get(5, "user-1", "name"), Optional.of("ada"));
        });
        test("L1 a deleted field can be set again", () -> {
            var db = new InMemoryDb();
            db.set(1, "user-1", "name", "ada");
            db.delete(2, "user-1", "name");
            db.set(3, "user-1", "name", "linus");
            eq(db.get(4, "user-1", "name"), Optional.of("linus"));
        });

        test("L2 scan lists fields sorted by name", () -> {
            var db = new InMemoryDb();
            db.set(1, "user-1", "name", "ada");
            db.set(2, "user-1", "city", "london");
            db.set(3, "user-1", "age", "36");
            eq(db.scan(4, "user-1"), List.of("age(36)", "city(london)", "name(ada)"));
        });
        test("L2 scan of a missing key is empty", () -> {
            var db = new InMemoryDb();
            eq("empty database", db.scan(1, "user-1"), List.of());
            db.set(2, "user-1", "name", "ada");
            eq("other key", db.scan(3, "user-2"), List.of());
        });
        test("L2 scan reflects updates and deletes", () -> {
            var db = new InMemoryDb();
            db.set(1, "order-7", "a", "1");
            db.set(2, "order-7", "b", "2");
            db.set(3, "order-7", "c", "3");
            db.set(4, "order-7", "b", "20");
            db.delete(5, "order-7", "a");
            eq("after update and delete", db.scan(6, "order-7"), List.of("b(20)", "c(3)"));
            db.delete(7, "order-7", "b");
            db.delete(8, "order-7", "c");
            eq("after deleting every field", db.scan(9, "order-7"), List.of());
        });
        test("L2 scanPrefix filters by field name", () -> {
            var db = new InMemoryDb();
            db.set(1, "user-1", "name", "ada");
            db.set(2, "user-1", "addr_zip", "e1");
            db.set(3, "user-1", "age", "36");
            db.set(4, "user-1", "addr_city", "london");
            db.set(5, "user-1", "a", "x");
            eq("prefix addr_", db.scanPrefix(6, "user-1", "addr_"), List.of("addr_city(london)", "addr_zip(e1)"));
            eq("prefix a", db.scanPrefix(7, "user-1", "a"), List.of("a(x)", "addr_city(london)", "addr_zip(e1)", "age(36)"));
            eq("whole field name", db.scanPrefix(8, "user-1", "age"), List.of("age(36)"));
            eq("no match", db.scanPrefix(9, "user-1", "zz"), List.of());
        });
        test("L2 scanPrefix with an empty prefix lists every field", () -> {
            var db = new InMemoryDb();
            db.set(1, "user-1", "name", "ada");
            db.set(2, "user-1", "city", "london");
            eq(db.scanPrefix(3, "user-1", ""), List.of("city(london)", "name(ada)"));
            eq("missing key", db.scanPrefix(4, "user-2", ""), List.of());
        });

        test("L3 a field with a TTL expires", () -> {
            var db = new InMemoryDb();
            db.setWithTtl(10, "session-1", "token", "abc", 5);
            eq("at 11", db.get(11, "session-1", "token"), Optional.of("abc"));
            eq("at 14", db.get(14, "session-1", "token"), Optional.of("abc"));
            eq("at 15", db.get(15, "session-1", "token"), Optional.empty());
        });
        test("L3 expired fields are left out of scans", () -> {
            var db = new InMemoryDb();
            db.set(1, "session-1", "user", "ada");
            db.setWithTtl(2, "session-1", "token", "abc", 10);
            db.setWithTtl(3, "session-1", "theme", "dark", 20);
            eq("at 4", db.scan(4, "session-1"), List.of("theme(dark)", "token(abc)", "user(ada)"));
            eq("at 12", db.scan(12, "session-1"), List.of("theme(dark)", "user(ada)"));
            eq("prefix t at 13", db.scanPrefix(13, "session-1", "t"), List.of("theme(dark)"));
            eq("prefix t at 23", db.scanPrefix(23, "session-1", "t"), List.of());
        });
        test("L3 delete of an expired field is false", () -> {
            var db = new InMemoryDb();
            db.setWithTtl(1, "session-1", "token", "abc", 3);
            db.setWithTtl(2, "session-1", "nonce", "xyz", 10);
            eq("expired", db.delete(4, "session-1", "token"), false);
            eq("live", db.delete(5, "session-1", "nonce"), true);
            eq("after delete", db.get(6, "session-1", "nonce"), Optional.empty());
        });
        test("L3 set removes the TTL", () -> {
            var db = new InMemoryDb();
            db.setWithTtl(1, "session-1", "token", "abc", 5);
            db.set(2, "session-1", "token", "def");
            eq(db.get(100, "session-1", "token"), Optional.of("def"));
        });
        test("L3 setWithTtl replaces the value and the TTL", () -> {
            var db = new InMemoryDb();
            db.set(1, "session-1", "token", "abc");
            db.setWithTtl(2, "session-1", "token", "def", 10);
            eq("at 11", db.get(11, "session-1", "token"), Optional.of("def"));
            eq("at 12", db.get(12, "session-1", "token"), Optional.empty());
            db.setWithTtl(20, "session-1", "token", "ghi", 5);
            db.setWithTtl(23, "session-1", "token", "jkl", 5);
            eq("at 26", db.get(26, "session-1", "token"), Optional.of("jkl"));
            eq("at 28", db.get(28, "session-1", "token"), Optional.empty());
        });
        test("L3 an expired field can be set again", () -> {
            var db = new InMemoryDb();
            db.setWithTtl(1, "session-1", "token", "abc", 2);
            eq("expired", db.get(3, "session-1", "token"), Optional.empty());
            db.set(4, "session-1", "token", "def");
            eq("set again", db.get(5, "session-1", "token"), Optional.of("def"));
            eq(db.scan(6, "session-1"), List.of("token(def)"));
        });

        test("L4 backup counts records with a live field", () -> {
            var db = new InMemoryDb();
            eq("empty database", db.backup(1), 0);
            db.set(2, "user-1", "name", "ada");
            db.set(3, "user-2", "name", "grace");
            db.setWithTtl(4, "user-3", "token", "abc", 5);
            db.delete(5, "user-2", "name");
            eq("user-1 and user-3", db.backup(6), 2);
            eq("user-3 has expired", db.backup(9), 1);
        });
        test("L4 restore brings back the snapshot", () -> {
            var db = new InMemoryDb();
            db.set(1, "user-1", "name", "ada");
            db.set(2, "user-1", "city", "london");
            db.backup(3);
            db.set(4, "user-1", "name", "grace");
            db.delete(5, "user-1", "city");
            db.set(6, "user-2", "name", "linus");
            db.restore(7, 3);
            eq("user-1", db.scan(8, "user-1"), List.of("city(london)", "name(ada)"));
            eq("user-2 did not exist yet", db.get(9, "user-2", "name"), Optional.empty());
        });
        test("L4 restore picks the latest backup at or before the given time", () -> {
            var db = new InMemoryDb();
            db.set(1, "cart-1", "item", "pizza");
            db.backup(2);
            db.set(3, "cart-1", "item", "noodles");
            db.backup(4);
            db.set(5, "cart-1", "item", "soup");
            db.restore(6, 3);
            eq("restore(6, 3)", db.get(7, "cart-1", "item"), Optional.of("pizza"));
            db.restore(8, 4);
            eq("restore(8, 4)", db.get(9, "cart-1", "item"), Optional.of("noodles"));
            db.restore(10, 2);
            eq("restore(10, 2)", db.get(11, "cart-1", "item"), Optional.of("pizza"));
            db.restore(12, 11);
            eq("restore(12, 11)", db.get(13, "cart-1", "item"), Optional.of("noodles"));
        });
        test("L4 restore keeps the remaining TTL", () -> {
            var db = new InMemoryDb();
            db.setWithTtl(10, "session-1", "token", "abc", 20);
            eq("backup", db.backup(15), 1);
            eq("expired before the restore", db.get(35, "session-1", "token"), Optional.empty());
            db.restore(40, 15);
            eq("at 54", db.get(54, "session-1", "token"), Optional.of("abc"));
            eq("at 55", db.get(55, "session-1", "token"), Optional.empty());
        });
        test("L4 restore leaves out fields that had expired at backup time", () -> {
            var db = new InMemoryDb();
            db.setWithTtl(1, "session-1", "token", "abc", 2);
            db.set(2, "session-1", "user", "ada");
            eq("backup", db.backup(5), 1);
            db.restore(6, 5);
            eq("expired token", db.get(7, "session-1", "token"), Optional.empty());
            eq("scan", db.scan(8, "session-1"), List.of("user(ada)"));
            eq("no TTL after restore", db.get(1000, "session-1", "user"), Optional.of("ada"));
        });
        test("L4 later writes don't change a backup", () -> {
            var db = new InMemoryDb();
            db.set(1, "cart-1", "item", "pizza");
            db.backup(2);
            db.set(3, "cart-1", "item", "noodles");
            db.restore(4, 2);
            db.set(5, "cart-1", "item", "soup");
            db.set(6, "cart-1", "drink", "tea");
            db.restore(7, 2);
            eq(db.scan(8, "cart-1"), List.of("item(pizza)"));
        });
        test("L4 each restore counts the TTL from its own time", () -> {
            var db = new InMemoryDb();
            db.setWithTtl(1, "session-1", "token", "abc", 10);
            db.backup(4);
            db.restore(20, 4);
            eq("first restore at 26", db.get(26, "session-1", "token"), Optional.of("abc"));
            eq("first restore at 27", db.get(27, "session-1", "token"), Optional.empty());
            db.restore(50, 4);
            eq("second restore at 56", db.get(56, "session-1", "token"), Optional.of("abc"));
            eq("second restore at 57", db.get(57, "session-1", "token"), Optional.empty());
        });

        test("L4 100,000 mixed operations within 2 seconds", () -> {
            var db = new InMemoryDb();
            // hits, deleted, scanned rows, characters, backed up records
            long[] totals = new long[5];
            within(2000, "100,000 operations", () -> {
                long state = 1;
                for (long ts = 1; ts <= 100_000; ts++) {
                    state = state * 48271 % 2147483647;
                    String key = "k" + state % 2000;
                    String field = "f" + state / 2000 % 50;
                    long op = state / 100_000 % 20;
                    if (ts % 10_000 == 0) {
                        totals[4] += db.backup(ts);
                    } else if (ts == 55_555) {
                        db.restore(ts, 35_000);
                    } else if (ts == 88_888) {
                        db.restore(ts, 70_000);
                    } else if (op < 8) {
                        db.set(ts, key, field, "v" + ts);
                    } else if (op < 11) {
                        db.setWithTtl(ts, key, field, "t" + ts, 1 + state % 3000);
                    } else if (op < 15) {
                        Optional<String> value = db.get(ts, key, field);
                        if (value.isPresent()) {
                            totals[0]++;
                            totals[3] += value.get().length();
                        }
                    } else if (op < 17) {
                        if (db.delete(ts, key, field)) {
                            totals[1]++;
                        }
                    } else {
                        List<String> rows = op < 19 ? db.scan(ts, key) : db.scanPrefix(ts, key, "f1");
                        totals[2] += rows.size();
                        for (String row : rows) {
                            totals[3] += row.length();
                        }
                    }
                }
            });
            eq("hits, deleted, scanned rows, characters, backed up records", totals, new long[] {2546, 1250, 72238, 776372, 19722});
        });

        runTests();
    }
}
