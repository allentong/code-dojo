use std::collections::{BTreeMap, HashMap};

#[derive(Clone)]
struct Field {
    value: String,
    /// The field lives while `ts < expires_at`. `None` means it never expires.
    expires_at: Option<i64>,
}

impl Field {
    fn live_at(&self, ts: i64) -> bool {
        self.expires_at.map_or(true, |e| ts < e)
    }
}

/// Key -> fields. A `BTreeMap` keeps each record's fields sorted for the scans.
type Records = HashMap<String, BTreeMap<String, Field>>;

/// Copies the fields that are live at `from` and moves each expiry by
/// `to - from`, so a field keeps the lifetime it had left. A backup is stored
/// relative to time 0 (each expiry becomes the remaining lifetime), and a
/// restore moves it forward to the restore time.
fn rebase(records: &Records, from: i64, to: i64) -> Records {
    records
        .iter()
        .filter_map(|(key, fields)| {
            let kept: BTreeMap<String, Field> = fields
                .iter()
                .filter(|(_, f)| f.live_at(from))
                .map(|(name, f)| {
                    let moved = Field { value: f.value.clone(), expires_at: f.expires_at.map(|e| e - from + to) };
                    (name.clone(), moved)
                })
                .collect();
            (!kept.is_empty()).then(|| (key.clone(), kept))
        })
        .collect()
}

#[derive(Default)]
pub struct InMemoryDb {
    records: Records,
    backups: BTreeMap<i64, Records>,
}

impl InMemoryDb {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn set(&mut self, _ts: i64, key: &str, field: &str, value: &str) {
        self.put(key, field, value, None);
    }

    pub fn get(&self, ts: i64, key: &str, field: &str) -> Option<&str> {
        self.live(ts, key, field).map(|f| f.value.as_str())
    }

    pub fn delete(&mut self, ts: i64, key: &str, field: &str) -> bool {
        let Some(fields) = self.records.get_mut(key) else {
            return false;
        };
        let removed = fields.remove(field).is_some_and(|f| f.live_at(ts));
        if fields.is_empty() {
            self.records.remove(key);
        }
        removed
    }

    pub fn scan(&self, ts: i64, key: &str) -> Vec<String> {
        self.scan_prefix(ts, key, "")
    }

    pub fn scan_prefix(&self, ts: i64, key: &str, prefix: &str) -> Vec<String> {
        let Some(fields) = self.records.get(key) else {
            return Vec::new();
        };
        fields
            .iter()
            .filter(|(name, f)| name.starts_with(prefix) && f.live_at(ts))
            .map(|(name, f)| format!("{}({})", name, f.value))
            .collect()
    }

    pub fn set_with_ttl(&mut self, ts: i64, key: &str, field: &str, value: &str, ttl: i64) {
        self.put(key, field, value, Some(ts + ttl));
    }

    pub fn backup(&mut self, ts: i64) -> usize {
        let snapshot = rebase(&self.records, ts, 0);
        let count = snapshot.len();
        self.backups.insert(ts, snapshot);
        count
    }

    pub fn restore(&mut self, ts: i64, backup_ts: i64) {
        let (_, snapshot) = self
            .backups
            .range(..=backup_ts)
            .next_back()
            .expect("a backup taken at or before backup_ts");
        self.records = rebase(snapshot, 0, ts);
    }

    fn put(&mut self, key: &str, field: &str, value: &str, expires_at: Option<i64>) {
        let fields = self.records.entry(key.to_string()).or_default();
        fields.insert(field.to_string(), Field { value: value.to_string(), expires_at });
    }

    fn live(&self, ts: i64, key: &str, field: &str) -> Option<&Field> {
        self.records.get(key)?.get(field).filter(|f| f.live_at(ts))
    }
}
