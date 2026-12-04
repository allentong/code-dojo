/// Returns the length of the longest substring of `s` with no repeated
/// character.
pub fn longest_unique_run(s: &str) -> usize {
    todo!("implement longest_unique_run")
}

/// `timestamps` are sorted ascending and may repeat; `window_ms` is at least
/// 1. Returns the largest number of timestamps inside any window
/// `[t, t + window_ms)`.
pub fn busiest_window(timestamps: &[i64], window_ms: i64) -> usize {
    todo!("implement busiest_window")
}

/// Allows each user at most `limit` requests in any rolling window of
/// `window_ms` milliseconds.
pub struct RateLimiter {
    // TODO: replace these fields
    limit: usize,
    window_ms: i64,
}

impl RateLimiter {
    pub fn new(limit: usize, window_ms: i64) -> Self {
        todo!("implement new")
    }

    /// True when the user has fewer than `limit` allowed requests with a
    /// timestamp greater than `now_ms - window_ms`. An allowed request counts;
    /// a denied one doesn't. `now_ms` never decreases from one call to the next.
    pub fn allow(&mut self, user_id: &str, now_ms: i64) -> bool {
        todo!("implement allow")
    }
}
