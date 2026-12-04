use std::collections::{HashMap, VecDeque};

pub fn longest_unique_run(s: &str) -> usize {
    let mut last_seen: HashMap<char, usize> = HashMap::new();
    let mut start = 0; // first index of the current run
    let mut best = 0;
    for (i, c) in s.chars().enumerate() {
        // Only a repeat inside the current run moves the start. Older ones are
        // already behind it, and the start never moves backwards.
        if let Some(&prev) = last_seen.get(&c) {
            start = start.max(prev + 1);
        }
        last_seen.insert(c, i);
        best = best.max(i + 1 - start);
    }
    best
}

pub fn busiest_window(timestamps: &[i64], window_ms: i64) -> usize {
    let mut best = 0;
    let mut left = 0;
    for (right, &newest) in timestamps.iter().enumerate() {
        // Drop everything too old to share a window with the newest timestamp.
        while newest - timestamps[left] >= window_ms {
            left += 1;
        }
        best = best.max(right + 1 - left);
    }
    best
}

pub struct RateLimiter {
    limit: usize,
    window_ms: i64,
    // Each user's allowed timestamps inside the window, oldest first.
    users: HashMap<String, VecDeque<i64>>,
}

impl RateLimiter {
    pub fn new(limit: usize, window_ms: i64) -> Self {
        RateLimiter { limit, window_ms, users: HashMap::new() }
    }

    pub fn allow(&mut self, user_id: &str, now_ms: i64) -> bool {
        let times = self.users.entry(user_id.to_string()).or_default();
        let expired = now_ms - self.window_ms;
        while times.front().is_some_and(|&t| t <= expired) {
            times.pop_front();
        }
        if times.len() >= self.limit {
            return false;
        }
        times.push_back(now_ms);
        true
    }
}
