import { eq, run, test, within } from "./dojo.js";
import { InMemoryDb } from "./solution.js";

test("L1 get on an empty database is undefined", () => {
  const db = new InMemoryDb();
  eq(db.get(1, "user-1", "name"), undefined);
});
test("L1 set then get", () => {
  const db = new InMemoryDb();
  db.set(1, "user-1", "name", "ada");
  eq(db.get(2, "user-1", "name"), "ada");
  eq(db.get(3, "user-1", "city"), undefined, "other field");
  eq(db.get(4, "user-2", "name"), undefined, "other key");
});
test("L1 set replaces a value", () => {
  const db = new InMemoryDb();
  db.set(1, "user-1", "name", "ada");
  db.set(2, "user-1", "name", "grace");
  eq(db.get(3, "user-1", "name"), "grace");
});
test("L1 records are independent", () => {
  const db = new InMemoryDb();
  db.set(1, "user-1", "name", "ada");
  db.set(2, "user-2", "name", "grace");
  db.set(3, "user-1", "city", "london");
  eq(db.get(4, "user-1", "name"), "ada", "user-1 name");
  eq(db.get(5, "user-2", "name"), "grace", "user-2 name");
  eq(db.get(6, "user-2", "city"), undefined, "user-2 city");
});
test("L1 delete removes a field", () => {
  const db = new InMemoryDb();
  db.set(1, "user-1", "name", "ada");
  db.set(2, "user-1", "city", "london");
  eq(db.delete(3, "user-1", "name"), true, "first delete");
  eq(db.get(4, "user-1", "name"), undefined, "name after delete");
  eq(db.get(5, "user-1", "city"), "london", "city after delete");
  eq(db.delete(6, "user-1", "name"), false, "second delete");
});
test("L1 delete of a missing key or field is false", () => {
  const db = new InMemoryDb();
  eq(db.delete(1, "user-1", "name"), false, "empty database");
  db.set(2, "user-1", "name", "ada");
  eq(db.delete(3, "user-1", "city"), false, "missing field");
  eq(db.delete(4, "user-2", "name"), false, "missing key");
  eq(db.get(5, "user-1", "name"), "ada");
});
test("L1 a deleted field can be set again", () => {
  const db = new InMemoryDb();
  db.set(1, "user-1", "name", "ada");
  db.delete(2, "user-1", "name");
  db.set(3, "user-1", "name", "linus");
  eq(db.get(4, "user-1", "name"), "linus");
});

test("L2 scan lists fields sorted by name", () => {
  const db = new InMemoryDb();
  db.set(1, "user-1", "name", "ada");
  db.set(2, "user-1", "city", "london");
  db.set(3, "user-1", "age", "36");
  eq(db.scan(4, "user-1"), ["age(36)", "city(london)", "name(ada)"]);
});
test("L2 scan of a missing key is empty", () => {
  const db = new InMemoryDb();
  eq(db.scan(1, "user-1"), [], "empty database");
  db.set(2, "user-1", "name", "ada");
  eq(db.scan(3, "user-2"), [], "other key");
});
test("L2 scan reflects updates and deletes", () => {
  const db = new InMemoryDb();
  db.set(1, "order-7", "a", "1");
  db.set(2, "order-7", "b", "2");
  db.set(3, "order-7", "c", "3");
  db.set(4, "order-7", "b", "20");
  db.delete(5, "order-7", "a");
  eq(db.scan(6, "order-7"), ["b(20)", "c(3)"], "after update and delete");
  db.delete(7, "order-7", "b");
  db.delete(8, "order-7", "c");
  eq(db.scan(9, "order-7"), [], "after deleting every field");
});
test("L2 scanPrefix filters by field name", () => {
  const db = new InMemoryDb();
  db.set(1, "user-1", "name", "ada");
  db.set(2, "user-1", "addr_zip", "e1");
  db.set(3, "user-1", "age", "36");
  db.set(4, "user-1", "addr_city", "london");
  db.set(5, "user-1", "a", "x");
  eq(db.scanPrefix(6, "user-1", "addr_"), ["addr_city(london)", "addr_zip(e1)"], "prefix addr_");
  eq(db.scanPrefix(7, "user-1", "a"), ["a(x)", "addr_city(london)", "addr_zip(e1)", "age(36)"], "prefix a");
  eq(db.scanPrefix(8, "user-1", "age"), ["age(36)"], "whole field name");
  eq(db.scanPrefix(9, "user-1", "zz"), [], "no match");
});
test("L2 scanPrefix with an empty prefix lists every field", () => {
  const db = new InMemoryDb();
  db.set(1, "user-1", "name", "ada");
  db.set(2, "user-1", "city", "london");
  eq(db.scanPrefix(3, "user-1", ""), ["city(london)", "name(ada)"]);
  eq(db.scanPrefix(4, "user-2", ""), [], "missing key");
});

test("L3 a field with a TTL expires", () => {
  const db = new InMemoryDb();
  db.setWithTtl(10, "session-1", "token", "abc", 5);
  eq(db.get(11, "session-1", "token"), "abc", "at 11");
  eq(db.get(14, "session-1", "token"), "abc", "at 14");
  eq(db.get(15, "session-1", "token"), undefined, "at 15");
});
test("L3 expired fields are left out of scans", () => {
  const db = new InMemoryDb();
  db.set(1, "session-1", "user", "ada");
  db.setWithTtl(2, "session-1", "token", "abc", 10);
  db.setWithTtl(3, "session-1", "theme", "dark", 20);
  eq(db.scan(4, "session-1"), ["theme(dark)", "token(abc)", "user(ada)"], "at 4");
  eq(db.scan(12, "session-1"), ["theme(dark)", "user(ada)"], "at 12");
  eq(db.scanPrefix(13, "session-1", "t"), ["theme(dark)"], "prefix t at 13");
  eq(db.scanPrefix(23, "session-1", "t"), [], "prefix t at 23");
});
test("L3 delete of an expired field is false", () => {
  const db = new InMemoryDb();
  db.setWithTtl(1, "session-1", "token", "abc", 3);
  db.setWithTtl(2, "session-1", "nonce", "xyz", 10);
  eq(db.delete(4, "session-1", "token"), false, "expired");
  eq(db.delete(5, "session-1", "nonce"), true, "live");
  eq(db.get(6, "session-1", "nonce"), undefined, "after delete");
});
test("L3 set removes the TTL", () => {
  const db = new InMemoryDb();
  db.setWithTtl(1, "session-1", "token", "abc", 5);
  db.set(2, "session-1", "token", "def");
  eq(db.get(100, "session-1", "token"), "def");
});
test("L3 setWithTtl replaces the value and the TTL", () => {
  const db = new InMemoryDb();
  db.set(1, "session-1", "token", "abc");
  db.setWithTtl(2, "session-1", "token", "def", 10);
  eq(db.get(11, "session-1", "token"), "def", "at 11");
  eq(db.get(12, "session-1", "token"), undefined, "at 12");
  db.setWithTtl(20, "session-1", "token", "ghi", 5);
  db.setWithTtl(23, "session-1", "token", "jkl", 5);
  eq(db.get(26, "session-1", "token"), "jkl", "at 26");
  eq(db.get(28, "session-1", "token"), undefined, "at 28");
});
test("L3 an expired field can be set again", () => {
  const db = new InMemoryDb();
  db.setWithTtl(1, "session-1", "token", "abc", 2);
  eq(db.get(3, "session-1", "token"), undefined, "expired");
  db.set(4, "session-1", "token", "def");
  eq(db.get(5, "session-1", "token"), "def", "set again");
  eq(db.scan(6, "session-1"), ["token(def)"]);
});

test("L4 backup counts records with a live field", () => {
  const db = new InMemoryDb();
  eq(db.backup(1), 0, "empty database");
  db.set(2, "user-1", "name", "ada");
  db.set(3, "user-2", "name", "grace");
  db.setWithTtl(4, "user-3", "token", "abc", 5);
  db.delete(5, "user-2", "name");
  eq(db.backup(6), 2, "user-1 and user-3");
  eq(db.backup(9), 1, "user-3 has expired");
});
test("L4 restore brings back the snapshot", () => {
  const db = new InMemoryDb();
  db.set(1, "user-1", "name", "ada");
  db.set(2, "user-1", "city", "london");
  db.backup(3);
  db.set(4, "user-1", "name", "grace");
  db.delete(5, "user-1", "city");
  db.set(6, "user-2", "name", "linus");
  db.restore(7, 3);
  eq(db.scan(8, "user-1"), ["city(london)", "name(ada)"], "user-1");
  eq(db.get(9, "user-2", "name"), undefined, "user-2 did not exist yet");
});
test("L4 restore picks the latest backup at or before the given time", () => {
  const db = new InMemoryDb();
  db.set(1, "cart-1", "item", "pizza");
  db.backup(2);
  db.set(3, "cart-1", "item", "noodles");
  db.backup(4);
  db.set(5, "cart-1", "item", "soup");
  db.restore(6, 3);
  eq(db.get(7, "cart-1", "item"), "pizza", "restore(6, 3)");
  db.restore(8, 4);
  eq(db.get(9, "cart-1", "item"), "noodles", "restore(8, 4)");
  db.restore(10, 2);
  eq(db.get(11, "cart-1", "item"), "pizza", "restore(10, 2)");
  db.restore(12, 11);
  eq(db.get(13, "cart-1", "item"), "noodles", "restore(12, 11)");
});
test("L4 restore keeps the remaining TTL", () => {
  const db = new InMemoryDb();
  db.setWithTtl(10, "session-1", "token", "abc", 20);
  eq(db.backup(15), 1, "backup");
  eq(db.get(35, "session-1", "token"), undefined, "expired before the restore");
  db.restore(40, 15);
  eq(db.get(54, "session-1", "token"), "abc", "at 54");
  eq(db.get(55, "session-1", "token"), undefined, "at 55");
});
test("L4 restore leaves out fields that had expired at backup time", () => {
  const db = new InMemoryDb();
  db.setWithTtl(1, "session-1", "token", "abc", 2);
  db.set(2, "session-1", "user", "ada");
  eq(db.backup(5), 1, "backup");
  db.restore(6, 5);
  eq(db.get(7, "session-1", "token"), undefined, "expired token");
  eq(db.scan(8, "session-1"), ["user(ada)"], "scan");
  eq(db.get(1000, "session-1", "user"), "ada", "no TTL after restore");
});
test("L4 later writes don't change a backup", () => {
  const db = new InMemoryDb();
  db.set(1, "cart-1", "item", "pizza");
  db.backup(2);
  db.set(3, "cart-1", "item", "noodles");
  db.restore(4, 2);
  db.set(5, "cart-1", "item", "soup");
  db.set(6, "cart-1", "drink", "tea");
  db.restore(7, 2);
  eq(db.scan(8, "cart-1"), ["item(pizza)"]);
});
test("L4 each restore counts the TTL from its own time", () => {
  const db = new InMemoryDb();
  db.setWithTtl(1, "session-1", "token", "abc", 10);
  db.backup(4);
  db.restore(20, 4);
  eq(db.get(26, "session-1", "token"), "abc", "first restore at 26");
  eq(db.get(27, "session-1", "token"), undefined, "first restore at 27");
  db.restore(50, 4);
  eq(db.get(56, "session-1", "token"), "abc", "second restore at 56");
  eq(db.get(57, "session-1", "token"), undefined, "second restore at 57");
});

test("L4 100,000 mixed operations within 2 seconds", () => {
  const db = new InMemoryDb();
  const totals = within(2000, "100,000 operations", () => {
    let state = 1;
    let hits = 0;
    let deleted = 0;
    let scanned = 0;
    let chars = 0;
    let backedUp = 0;
    for (let ts = 1; ts <= 100_000; ts++) {
      state = (state * 48271) % 2147483647;
      const key = `k${state % 2000}`;
      const field = `f${Math.floor(state / 2000) % 50}`;
      const op = Math.floor(state / 100_000) % 20;
      if (ts % 10_000 === 0) {
        backedUp += db.backup(ts);
      } else if (ts === 55_555) {
        db.restore(ts, 35_000);
      } else if (ts === 88_888) {
        db.restore(ts, 70_000);
      } else if (op < 8) {
        db.set(ts, key, field, `v${ts}`);
      } else if (op < 11) {
        db.setWithTtl(ts, key, field, `t${ts}`, 1 + (state % 3000));
      } else if (op < 15) {
        const value = db.get(ts, key, field);
        if (value !== undefined) {
          hits++;
          chars += value.length;
        }
      } else if (op < 17) {
        if (db.delete(ts, key, field)) deleted++;
      } else {
        const rows = op < 19 ? db.scan(ts, key) : db.scanPrefix(ts, key, "f1");
        scanned += rows.length;
        for (const row of rows) chars += row.length;
      }
    }
    return [hits, deleted, scanned, chars, backedUp];
  });
  eq(totals, [2546, 1250, 72238, 776372, 19722], "hits, deleted, scanned rows, characters, backed up records");
});

await run();
