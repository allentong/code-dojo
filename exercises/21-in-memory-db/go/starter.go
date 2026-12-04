package main

// InMemoryDB is an in-memory database of records. Each record has a key and
// string fields. Every call gets a timestamp ts, and timestamps strictly
// increase from call to call.
type InMemoryDB struct {
	// your fields
}

// NewInMemoryDB returns an empty database.
func NewInMemoryDB() *InMemoryDB {
	panic("TODO: implement NewInMemoryDB")
}

// Level 1

// Set stores value in the record's field, replacing any previous value.
func (db *InMemoryDB) Set(ts int64, key, field, value string) {
	panic("TODO: implement Set")
}

// Get returns the field's value and true, or "" and false if the record or
// field doesn't exist.
func (db *InMemoryDB) Get(ts int64, key, field string) (string, bool) {
	panic("TODO: implement Get")
}

// Delete removes the field. It returns true if the field existed.
func (db *InMemoryDB) Delete(ts int64, key, field string) bool {
	panic("TODO: implement Delete")
}

// Level 2

// Scan returns the record's fields as "field(value)", sorted by field. It
// returns an empty slice for a missing record.
func (db *InMemoryDB) Scan(ts int64, key string) []string {
	panic("TODO: implement Scan")
}

// ScanPrefix is like Scan, but only for the fields whose name starts with prefix.
func (db *InMemoryDB) ScanPrefix(ts int64, key, prefix string) []string {
	panic("TODO: implement ScanPrefix")
}

// Level 3

// SetWithTTL is like Set, but the field only exists while ts <= t < ts + ttl.
func (db *InMemoryDB) SetWithTTL(ts int64, key, field, value string, ttl int64) {
	panic("TODO: implement SetWithTTL")
}

// Level 4

// Backup saves a snapshot and returns how many records have at least one
// live field.
func (db *InMemoryDB) Backup(ts int64) int {
	panic("TODO: implement Backup")
}

// Restore replaces the database with the latest backup taken at or before
// backupTs. Fields with a TTL get the lifetime they had left at backup time,
// counted from ts.
func (db *InMemoryDB) Restore(ts, backupTs int64) {
	panic("TODO: implement Restore")
}
