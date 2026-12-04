use std::collections::HashMap;

pub struct Flows {
    /// `prefix[i]` is the sum of the first `i` days, so `prefix[0] == 0`.
    prefix: Vec<i64>,
}

impl Flows {
    pub fn new(amounts: &[i64]) -> Self {
        let mut prefix = Vec::with_capacity(amounts.len() + 1);
        prefix.push(0);
        let mut sum = 0;
        for &amount in amounts {
            sum += amount;
            prefix.push(sum);
        }
        Flows { prefix }
    }

    pub fn net(&self, from: usize, to: usize) -> i64 {
        self.prefix[to] - self.prefix[from]
    }
}

pub fn count_periods_with_net(amounts: &[i64], k: i64) -> u64 {
    // How often each prefix sum has appeared so far. The empty prefix counts
    // once, so periods that start on day 0 are found too.
    let mut seen: HashMap<i64, u64> = HashMap::from([(0, 1)]);
    let mut prefix = 0;
    let mut count = 0;
    for &amount in amounts {
        prefix += amount;
        // A period ending today sums to k when an earlier prefix is prefix - k.
        count += seen.get(&(prefix - k)).copied().unwrap_or(0);
        *seen.entry(prefix).or_insert(0) += 1;
    }
    count
}

pub fn longest_break_even(amounts: &[i64]) -> usize {
    // The first index where each prefix sum appeared. Two equal prefixes mark
    // a run that sums to 0, and the earliest one gives the longest run.
    let mut first_seen: HashMap<i64, usize> = HashMap::from([(0, 0)]);
    let mut prefix = 0;
    let mut best = 0;
    for (i, &amount) in amounts.iter().enumerate() {
        prefix += amount;
        let start = *first_seen.entry(prefix).or_insert(i + 1);
        best = best.max(i + 1 - start);
    }
    best
}
