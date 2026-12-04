/// An in-memory database of records. Each record has a key and string fields.
/// Every call gets a timestamp `ts`, and timestamps strictly increase from call to call.
pub struct InMemoryDb {
    // TODO: add your fields
}

impl InMemoryDb {
    /// Creates an empty database.
    pub fn new() -> Self {
        todo!("implement new")
    }

    // Level 1

    /// Stores `value` in the record's `field`, replacing any previous value.
    pub fn set(&mut self, ts: i64, key: &str, field: &str, value: &str) {
        todo!("implement set")
    }

    /// The field's value, or `None` if the record or field doesn't exist.
    pub fn get(&self, ts: i64, key: &str, field: &str) -> Option<&str> {
        todo!("implement get")
    }

    /// Removes the field. Returns true if it existed, false otherwise.
    pub fn delete(&mut self, ts: i64, key: &str, field: &str) -> bool {
        todo!("implement delete")
    }

    // Level 2

    /// The record's fields as "field(value)", sorted by field. Empty for a missing record.
    pub fn scan(&self, ts: i64, key: &str) -> Vec<String> {
        todo!("implement scan")
    }

    /// Like `scan`, but only the fields whose name starts with `prefix`.
    pub fn scan_prefix(&self, ts: i64, key: &str, prefix: &str) -> Vec<String> {
        todo!("implement scan_prefix")
    }

    // Level 3

    /// Like `set`, but the field only exists while `ts <= t < ts + ttl`.
    pub fn set_with_ttl(&mut self, ts: i64, key: &str, field: &str, value: &str, ttl: i64) {
        todo!("implement set_with_ttl")
    }

    // Level 4

    /// Saves a snapshot. Returns how many records have at least one live field.
    pub fn backup(&mut self, ts: i64) -> usize {
        todo!("implement backup")
    }

    /// Replaces the database with the latest backup taken at or before
    /// `backup_ts`. Fields with a TTL get the lifetime they had left at backup
    /// time, counted from `ts`.
    pub fn restore(&mut self, ts: i64, backup_ts: i64) {
        todo!("implement restore")
    }
}
