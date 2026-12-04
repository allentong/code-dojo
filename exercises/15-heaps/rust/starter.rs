/// One log line: when it happened (milliseconds since the epoch) and its text.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LogEntry {
    pub timestamp_ms: i64,
    pub message: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Driver {
    pub id: String,
    pub x: i32,
    pub y: i32,
}

/// Merges streams that are each sorted by timestamp into one sorted list.
/// Equal timestamps: lower stream index first, then original order.
pub fn merge_streams(streams: &[Vec<LogEntry>]) -> Vec<LogEntry> {
    todo!("implement merge_streams")
}

/// Records latencies and reports the median of everything recorded so far.
pub struct LatencyTracker {
    // TODO: add your fields
}

impl LatencyTracker {
    pub fn new() -> Self {
        todo!("implement new")
    }

    pub fn record(&mut self, ms: i32) {
        todo!("implement record")
    }

    /// The middle value, or the average of the two middle values when the
    /// count is even. Only called after at least one record.
    pub fn median(&self) -> f64 {
        todo!("implement median")
    }
}

/// The ids of the k drivers nearest to (x, y), nearest first, ties by id.
pub fn k_closest(drivers: &[Driver], x: i32, y: i32, k: usize) -> Vec<String> {
    todo!("implement k_closest")
}
