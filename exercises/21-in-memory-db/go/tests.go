package main

import "fmt"

func main() {
	// lookup holds both results of Get, so one Equal checks them together.
	type lookup struct {
		Value string
		Found bool
	}
	get := func(db *InMemoryDB, ts int64, key, field string) lookup {
		v, ok := db.Get(ts, key, field)
		return lookup{v, ok}
	}
	some := func(v string) lookup { return lookup{v, true} }
	none := lookup{}

	Test("L1 get on an empty database misses", func() {
		db := NewInMemoryDB()
		Equal(get(db, 1, "user-1", "name"), none)
	})
	Test("L1 set then get", func() {
		db := NewInMemoryDB()
		db.Set(1, "user-1", "name", "ada")
		Equal(get(db, 2, "user-1", "name"), some("ada"))
		EqualMsg("other field", get(db, 3, "user-1", "city"), none)
		EqualMsg("other key", get(db, 4, "user-2", "name"), none)
	})
	Test("L1 set replaces a value", func() {
		db := NewInMemoryDB()
		db.Set(1, "user-1", "name", "ada")
		db.Set(2, "user-1", "name", "grace")
		Equal(get(db, 3, "user-1", "name"), some("grace"))
	})
	Test("L1 records are independent", func() {
		db := NewInMemoryDB()
		db.Set(1, "user-1", "name", "ada")
		db.Set(2, "user-2", "name", "grace")
		db.Set(3, "user-1", "city", "london")
		EqualMsg("user-1 name", get(db, 4, "user-1", "name"), some("ada"))
		EqualMsg("user-2 name", get(db, 5, "user-2", "name"), some("grace"))
		EqualMsg("user-2 city", get(db, 6, "user-2", "city"), none)
	})
	Test("L1 delete removes a field", func() {
		db := NewInMemoryDB()
		db.Set(1, "user-1", "name", "ada")
		db.Set(2, "user-1", "city", "london")
		EqualMsg("first delete", db.Delete(3, "user-1", "name"), true)
		EqualMsg("name after delete", get(db, 4, "user-1", "name"), none)
		EqualMsg("city after delete", get(db, 5, "user-1", "city"), some("london"))
		EqualMsg("second delete", db.Delete(6, "user-1", "name"), false)
	})
	Test("L1 delete of a missing key or field is false", func() {
		db := NewInMemoryDB()
		EqualMsg("empty database", db.Delete(1, "user-1", "name"), false)
		db.Set(2, "user-1", "name", "ada")
		EqualMsg("missing field", db.Delete(3, "user-1", "city"), false)
		EqualMsg("missing key", db.Delete(4, "user-2", "name"), false)
		Equal(get(db, 5, "user-1", "name"), some("ada"))
	})
	Test("L1 a deleted field can be set again", func() {
		db := NewInMemoryDB()
		db.Set(1, "user-1", "name", "ada")
		db.Delete(2, "user-1", "name")
		db.Set(3, "user-1", "name", "linus")
		Equal(get(db, 4, "user-1", "name"), some("linus"))
	})

	Test("L2 scan lists fields sorted by name", func() {
		db := NewInMemoryDB()
		db.Set(1, "user-1", "name", "ada")
		db.Set(2, "user-1", "city", "london")
		db.Set(3, "user-1", "age", "36")
		Equal(db.Scan(4, "user-1"), []string{"age(36)", "city(london)", "name(ada)"})
	})
	Test("L2 scan of a missing key is empty", func() {
		db := NewInMemoryDB()
		EqualMsg("empty database", db.Scan(1, "user-1"), []string{})
		db.Set(2, "user-1", "name", "ada")
		EqualMsg("other key", db.Scan(3, "user-2"), []string{})
	})
	Test("L2 scan reflects updates and deletes", func() {
		db := NewInMemoryDB()
		db.Set(1, "order-7", "a", "1")
		db.Set(2, "order-7", "b", "2")
		db.Set(3, "order-7", "c", "3")
		db.Set(4, "order-7", "b", "20")
		db.Delete(5, "order-7", "a")
		EqualMsg("after update and delete", db.Scan(6, "order-7"), []string{"b(20)", "c(3)"})
		db.Delete(7, "order-7", "b")
		db.Delete(8, "order-7", "c")
		EqualMsg("after deleting every field", db.Scan(9, "order-7"), []string{})
	})
	Test("L2 ScanPrefix filters by field name", func() {
		db := NewInMemoryDB()
		db.Set(1, "user-1", "name", "ada")
		db.Set(2, "user-1", "addr_zip", "e1")
		db.Set(3, "user-1", "age", "36")
		db.Set(4, "user-1", "addr_city", "london")
		db.Set(5, "user-1", "a", "x")
		EqualMsg("prefix addr_", db.ScanPrefix(6, "user-1", "addr_"), []string{"addr_city(london)", "addr_zip(e1)"})
		EqualMsg("prefix a", db.ScanPrefix(7, "user-1", "a"), []string{"a(x)", "addr_city(london)", "addr_zip(e1)", "age(36)"})
		EqualMsg("whole field name", db.ScanPrefix(8, "user-1", "age"), []string{"age(36)"})
		EqualMsg("no match", db.ScanPrefix(9, "user-1", "zz"), []string{})
	})
	Test("L2 ScanPrefix with an empty prefix lists every field", func() {
		db := NewInMemoryDB()
		db.Set(1, "user-1", "name", "ada")
		db.Set(2, "user-1", "city", "london")
		Equal(db.ScanPrefix(3, "user-1", ""), []string{"city(london)", "name(ada)"})
		EqualMsg("missing key", db.ScanPrefix(4, "user-2", ""), []string{})
	})

	Test("L3 a field with a TTL expires", func() {
		db := NewInMemoryDB()
		db.SetWithTTL(10, "session-1", "token", "abc", 5)
		EqualMsg("at 11", get(db, 11, "session-1", "token"), some("abc"))
		EqualMsg("at 14", get(db, 14, "session-1", "token"), some("abc"))
		EqualMsg("at 15", get(db, 15, "session-1", "token"), none)
	})
	Test("L3 expired fields are left out of scans", func() {
		db := NewInMemoryDB()
		db.Set(1, "session-1", "user", "ada")
		db.SetWithTTL(2, "session-1", "token", "abc", 10)
		db.SetWithTTL(3, "session-1", "theme", "dark", 20)
		EqualMsg("at 4", db.Scan(4, "session-1"), []string{"theme(dark)", "token(abc)", "user(ada)"})
		EqualMsg("at 12", db.Scan(12, "session-1"), []string{"theme(dark)", "user(ada)"})
		EqualMsg("prefix t at 13", db.ScanPrefix(13, "session-1", "t"), []string{"theme(dark)"})
		EqualMsg("prefix t at 23", db.ScanPrefix(23, "session-1", "t"), []string{})
	})
	Test("L3 delete of an expired field is false", func() {
		db := NewInMemoryDB()
		db.SetWithTTL(1, "session-1", "token", "abc", 3)
		db.SetWithTTL(2, "session-1", "nonce", "xyz", 10)
		EqualMsg("expired", db.Delete(4, "session-1", "token"), false)
		EqualMsg("live", db.Delete(5, "session-1", "nonce"), true)
		EqualMsg("after delete", get(db, 6, "session-1", "nonce"), none)
	})
	Test("L3 set removes the TTL", func() {
		db := NewInMemoryDB()
		db.SetWithTTL(1, "session-1", "token", "abc", 5)
		db.Set(2, "session-1", "token", "def")
		Equal(get(db, 100, "session-1", "token"), some("def"))
	})
	Test("L3 SetWithTTL replaces the value and the TTL", func() {
		db := NewInMemoryDB()
		db.Set(1, "session-1", "token", "abc")
		db.SetWithTTL(2, "session-1", "token", "def", 10)
		EqualMsg("at 11", get(db, 11, "session-1", "token"), some("def"))
		EqualMsg("at 12", get(db, 12, "session-1", "token"), none)
		db.SetWithTTL(20, "session-1", "token", "ghi", 5)
		db.SetWithTTL(23, "session-1", "token", "jkl", 5)
		EqualMsg("at 26", get(db, 26, "session-1", "token"), some("jkl"))
		EqualMsg("at 28", get(db, 28, "session-1", "token"), none)
	})
	Test("L3 an expired field can be set again", func() {
		db := NewInMemoryDB()
		db.SetWithTTL(1, "session-1", "token", "abc", 2)
		EqualMsg("expired", get(db, 3, "session-1", "token"), none)
		db.Set(4, "session-1", "token", "def")
		EqualMsg("set again", get(db, 5, "session-1", "token"), some("def"))
		Equal(db.Scan(6, "session-1"), []string{"token(def)"})
	})

	Test("L4 backup counts records with a live field", func() {
		db := NewInMemoryDB()
		EqualMsg("empty database", db.Backup(1), 0)
		db.Set(2, "user-1", "name", "ada")
		db.Set(3, "user-2", "name", "grace")
		db.SetWithTTL(4, "user-3", "token", "abc", 5)
		db.Delete(5, "user-2", "name")
		EqualMsg("user-1 and user-3", db.Backup(6), 2)
		EqualMsg("user-3 has expired", db.Backup(9), 1)
	})
	Test("L4 restore brings back the snapshot", func() {
		db := NewInMemoryDB()
		db.Set(1, "user-1", "name", "ada")
		db.Set(2, "user-1", "city", "london")
		db.Backup(3)
		db.Set(4, "user-1", "name", "grace")
		db.Delete(5, "user-1", "city")
		db.Set(6, "user-2", "name", "linus")
		db.Restore(7, 3)
		EqualMsg("user-1", db.Scan(8, "user-1"), []string{"city(london)", "name(ada)"})
		EqualMsg("user-2 did not exist yet", get(db, 9, "user-2", "name"), none)
	})
	Test("L4 restore picks the latest backup at or before the given time", func() {
		db := NewInMemoryDB()
		db.Set(1, "cart-1", "item", "pizza")
		db.Backup(2)
		db.Set(3, "cart-1", "item", "noodles")
		db.Backup(4)
		db.Set(5, "cart-1", "item", "soup")
		db.Restore(6, 3)
		EqualMsg("Restore(6, 3)", get(db, 7, "cart-1", "item"), some("pizza"))
		db.Restore(8, 4)
		EqualMsg("Restore(8, 4)", get(db, 9, "cart-1", "item"), some("noodles"))
		db.Restore(10, 2)
		EqualMsg("Restore(10, 2)", get(db, 11, "cart-1", "item"), some("pizza"))
		db.Restore(12, 11)
		EqualMsg("Restore(12, 11)", get(db, 13, "cart-1", "item"), some("noodles"))
	})
	Test("L4 restore keeps the remaining TTL", func() {
		db := NewInMemoryDB()
		db.SetWithTTL(10, "session-1", "token", "abc", 20)
		EqualMsg("backup", db.Backup(15), 1)
		EqualMsg("expired before the restore", get(db, 35, "session-1", "token"), none)
		db.Restore(40, 15)
		EqualMsg("at 54", get(db, 54, "session-1", "token"), some("abc"))
		EqualMsg("at 55", get(db, 55, "session-1", "token"), none)
	})
	Test("L4 restore leaves out fields that had expired at backup time", func() {
		db := NewInMemoryDB()
		db.SetWithTTL(1, "session-1", "token", "abc", 2)
		db.Set(2, "session-1", "user", "ada")
		EqualMsg("backup", db.Backup(5), 1)
		db.Restore(6, 5)
		EqualMsg("expired token", get(db, 7, "session-1", "token"), none)
		EqualMsg("scan", db.Scan(8, "session-1"), []string{"user(ada)"})
		EqualMsg("no TTL after restore", get(db, 1000, "session-1", "user"), some("ada"))
	})
	Test("L4 later writes don't change a backup", func() {
		db := NewInMemoryDB()
		db.Set(1, "cart-1", "item", "pizza")
		db.Backup(2)
		db.Set(3, "cart-1", "item", "noodles")
		db.Restore(4, 2)
		db.Set(5, "cart-1", "item", "soup")
		db.Set(6, "cart-1", "drink", "tea")
		db.Restore(7, 2)
		Equal(db.Scan(8, "cart-1"), []string{"item(pizza)"})
	})
	Test("L4 each restore counts the TTL from its own time", func() {
		db := NewInMemoryDB()
		db.SetWithTTL(1, "session-1", "token", "abc", 10)
		db.Backup(4)
		db.Restore(20, 4)
		EqualMsg("first restore at 26", get(db, 26, "session-1", "token"), some("abc"))
		EqualMsg("first restore at 27", get(db, 27, "session-1", "token"), none)
		db.Restore(50, 4)
		EqualMsg("second restore at 56", get(db, 56, "session-1", "token"), some("abc"))
		EqualMsg("second restore at 57", get(db, 57, "session-1", "token"), none)
	})

	Test("L4 100,000 mixed operations within 2 seconds", func() {
		db := NewInMemoryDB()
		var hits, deleted, scanned, chars, backedUp int
		Within(2000, "100,000 operations", func() {
			state := int64(1)
			for ts := int64(1); ts <= 100_000; ts++ {
				state = state * 48_271 % 2_147_483_647
				key := fmt.Sprintf("k%d", state%2000)
				field := fmt.Sprintf("f%d", state/2000%50)
				op := state / 100_000 % 20
				switch {
				case ts%10_000 == 0:
					backedUp += db.Backup(ts)
				case ts == 55_555:
					db.Restore(ts, 35_000)
				case ts == 88_888:
					db.Restore(ts, 70_000)
				case op < 8:
					db.Set(ts, key, field, fmt.Sprintf("v%d", ts))
				case op < 11:
					db.SetWithTTL(ts, key, field, fmt.Sprintf("t%d", ts), 1+state%3000)
				case op < 15:
					if v, ok := db.Get(ts, key, field); ok {
						hits++
						chars += len(v)
					}
				case op < 17:
					if db.Delete(ts, key, field) {
						deleted++
					}
				default:
					var rows []string
					if op < 19 {
						rows = db.Scan(ts, key)
					} else {
						rows = db.ScanPrefix(ts, key, "f1")
					}
					scanned += len(rows)
					for _, row := range rows {
						chars += len(row)
					}
				}
			}
		})
		label := "hits, deleted, scanned rows, characters, backed up records"
		EqualMsg(label, []int{hits, deleted, scanned, chars, backedUp}, []int{2546, 1250, 72238, 776372, 19722})
	})

	RunTests()
}
