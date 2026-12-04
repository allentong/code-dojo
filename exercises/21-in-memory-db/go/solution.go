package main

import (
	"fmt"
	"math"
	"slices"
	"sort"
	"strings"
)

// noExpiry is the expiry of a field set without a TTL.
const noExpiry = math.MaxInt64

// entry is a field's value. It lives while ts < expiresAt.
type entry struct {
	value     string
	expiresAt int64
}

func (e entry) liveAt(ts int64) bool { return ts < e.expiresAt }

// records maps key -> field name -> entry.
type records map[string]map[string]entry

type backup struct {
	ts      int64
	records records
}

// InMemoryDB is an in-memory database of records with string fields.
type InMemoryDB struct {
	records records
	backups []backup // in ascending ts order
}

func NewInMemoryDB() *InMemoryDB {
	return &InMemoryDB{records: records{}}
}

func (db *InMemoryDB) Set(ts int64, key, field, value string) {
	db.put(key, field, entry{value, noExpiry})
}

func (db *InMemoryDB) Get(ts int64, key, field string) (string, bool) {
	e, ok := db.live(ts, key, field)
	return e.value, ok
}

func (db *InMemoryDB) Delete(ts int64, key, field string) bool {
	if _, ok := db.live(ts, key, field); !ok {
		return false
	}
	fields := db.records[key]
	delete(fields, field)
	if len(fields) == 0 {
		delete(db.records, key)
	}
	return true
}

func (db *InMemoryDB) Scan(ts int64, key string) []string {
	return db.ScanPrefix(ts, key, "")
}

func (db *InMemoryDB) ScanPrefix(ts int64, key, prefix string) []string {
	fields := db.records[key]
	var names []string
	for name, e := range fields {
		if strings.HasPrefix(name, prefix) && e.liveAt(ts) {
			names = append(names, name)
		}
	}
	slices.Sort(names)
	out := make([]string, 0, len(names))
	for _, name := range names {
		out = append(out, fmt.Sprintf("%s(%s)", name, fields[name].value))
	}
	return out
}

func (db *InMemoryDB) SetWithTTL(ts int64, key, field, value string, ttl int64) {
	db.put(key, field, entry{value, ts + ttl})
}

func (db *InMemoryDB) Backup(ts int64) int {
	snapshot := rebase(db.records, ts, 0)
	db.backups = append(db.backups, backup{ts, snapshot})
	return len(snapshot)
}

func (db *InMemoryDB) Restore(ts, backupTs int64) {
	// The first backup taken after backupTs; the one before it is the latest at or before.
	i := sort.Search(len(db.backups), func(i int) bool { return db.backups[i].ts > backupTs })
	db.records = rebase(db.backups[i-1].records, 0, ts)
}

func (db *InMemoryDB) put(key, field string, e entry) {
	fields, ok := db.records[key]
	if !ok {
		fields = map[string]entry{}
		db.records[key] = fields
	}
	fields[field] = e
}

func (db *InMemoryDB) live(ts int64, key, field string) (entry, bool) {
	e, ok := db.records[key][field] // indexing a nil inner map is fine
	if !ok || !e.liveAt(ts) {
		return entry{}, false
	}
	return e, true
}

// rebase copies the fields that are live at from and moves each expiry by
// to - from, so a field keeps the lifetime it had left. A backup is stored
// relative to time 0 (each expiry becomes the remaining lifetime), and a
// restore moves it forward to the restore time.
func rebase(rs records, from, to int64) records {
	out := records{}
	for key, fields := range rs {
		kept := map[string]entry{}
		for name, e := range fields {
			if !e.liveAt(from) {
				continue
			}
			if e.expiresAt != noExpiry {
				e.expiresAt += to - from
			}
			kept[name] = e
		}
		if len(kept) > 0 {
			out[key] = kept
		}
	}
	return out
}
