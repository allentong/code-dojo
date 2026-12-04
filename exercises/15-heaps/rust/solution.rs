use std::cmp::Reverse;
use std::collections::BinaryHeap;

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

pub fn merge_streams(streams: &[Vec<LogEntry>]) -> Vec<LogEntry> {
    // BinaryHeap is a max-heap, so Reverse makes it a min-heap. Tuples compare
    // field by field: equal timestamps go to the lower stream index.
    let mut heads: BinaryHeap<Reverse<(i64, usize, usize)>> = streams
        .iter()
        .enumerate()
        .filter_map(|(s, stream)| stream.first().map(|e| Reverse((e.timestamp_ms, s, 0))))
        .collect();
    let mut merged = Vec::with_capacity(streams.iter().map(Vec::len).sum());
    while let Some(Reverse((_, s, pos))) = heads.pop() {
        merged.push(streams[s][pos].clone());
        if let Some(next) = streams[s].get(pos + 1) {
            heads.push(Reverse((next.timestamp_ms, s, pos + 1)));
        }
    }
    merged
}

/// `lower` holds the smaller half with its largest value on top, `upper` the
/// larger half with its smallest on top. `lower` has as many values as
/// `upper`, or one more, so the median is always at the top.
#[derive(Default)]
pub struct LatencyTracker {
    lower: BinaryHeap<i32>,
    upper: BinaryHeap<Reverse<i32>>,
}

impl LatencyTracker {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn record(&mut self, ms: i32) {
        match self.lower.peek() {
            Some(&top) if ms > top => self.upper.push(Reverse(ms)),
            _ => self.lower.push(ms),
        }
        if self.lower.len() > self.upper.len() + 1 {
            if let Some(moved) = self.lower.pop() {
                self.upper.push(Reverse(moved));
            }
        } else if self.upper.len() > self.lower.len() {
            if let Some(Reverse(moved)) = self.upper.pop() {
                self.lower.push(moved);
            }
        }
    }

    pub fn median(&self) -> f64 {
        let low = f64::from(*self.lower.peek().expect("median() needs at least one record"));
        match self.upper.peek() {
            Some(&Reverse(high)) if self.upper.len() == self.lower.len() => (low + f64::from(high)) / 2.0,
            _ => low,
        }
    }
}

pub fn k_closest(drivers: &[Driver], x: i32, y: i32, k: usize) -> Vec<String> {
    // A max-heap of the best k so far: the top is the worst of them, the one to drop.
    let mut best: BinaryHeap<(i64, &str)> = BinaryHeap::with_capacity(k + 1);
    for d in drivers {
        let dx = i64::from(d.x) - i64::from(x);
        let dy = i64::from(d.y) - i64::from(y);
        best.push((dx * dx + dy * dy, d.id.as_str()));
        if best.len() > k {
            best.pop();
        }
    }
    best.into_sorted_vec().into_iter().map(|(_, id)| id.to_string()).collect()
}
