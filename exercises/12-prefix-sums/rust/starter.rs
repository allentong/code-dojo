/// Net amounts over ranges of a ledger of daily amounts in cents.
pub struct Flows {
    // TODO: add your fields
}

impl Flows {
    /// Builds the ledger once, in O(n).
    pub fn new(amounts: &[i64]) -> Self {
        todo!("implement new")
    }

    /// The sum of `amounts[from..to]`: day `from` included, day `to` excluded.
    /// `from <= to <= amounts.len()`. O(1) per call.
    pub fn net(&self, from: usize, to: usize) -> i64 {
        todo!("implement net")
    }
}

/// How many non-empty runs of consecutive days sum to exactly `k`.
pub fn count_periods_with_net(amounts: &[i64], k: i64) -> u64 {
    todo!("implement count_periods_with_net")
}

/// The length of the longest run of consecutive days that sums to 0, or 0.
pub fn longest_break_even(amounts: &[i64]) -> usize {
    todo!("implement longest_break_even")
}
