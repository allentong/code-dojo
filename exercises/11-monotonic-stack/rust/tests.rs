mod dojo;
mod solution;

use dojo::*;
use solution::*;

/// n seeded pseudo-random integers in [lo, hi], the same in every language.
fn random_ints(n: usize, seed: i64, lo: i64, hi: i64) -> Vec<i64> {
    let mut state = seed;
    (0..n)
        .map(|_| {
            state = state * 48_271 % 2_147_483_647;
            lo + state % (hi - lo + 1)
        })
        .collect()
}

/// n values (n even) falling from n/2 to 1, then rising from 1 to n/2.
fn valley(n: usize) -> Vec<i64> {
    let half = (n / 2) as i64;
    (0..n as i64).map(|i| if i < half { half - i } else { i - half + 1 }).collect()
}

/// Reports the first differing index instead of printing a million values.
fn same<T: PartialEq + std::fmt::Debug>(what: &str, actual: &[T], expected: &[T]) {
    eq_msg(&format!("{what} length"), actual.len(), expected.len());
    if let Some(i) = (0..expected.len()).find(|&i| actual[i] != expected[i]) {
        eq_msg(&format!("{what}[{i}]"), &actual[i], &expected[i]);
    }
}

fn brute_days(prices: &[i64]) -> Vec<usize> {
    (0..prices.len())
        .map(|i| (i + 1..prices.len()).find(|&j| prices[j] > prices[i]).map_or(0, |j| j - i))
        .collect()
}

fn brute_rolling_max(values: &[i64], k: usize) -> Vec<i64> {
    values.windows(k).map(|w| *w.iter().max().unwrap()).collect()
}

fn brute_rectangle(heights: &[u32]) -> u64 {
    let mut best = 0;
    for i in 0..heights.len() {
        let mut low = heights[i];
        for j in i..heights.len() {
            low = low.min(heights[j]);
            best = best.max(low as u64 * (j - i + 1) as u64);
        }
    }
    best
}

fn main() {
    let mut t = Suite::new();
    t.test("days until higher: example from the prompt", || {
        eq(days_until_higher(&[73, 74, 75, 71, 69, 72, 76, 73]), vec![1, 1, 4, 2, 1, 1, 0, 0]);
    });
    t.test("days until higher: no days", || eq(days_until_higher(&[]), vec![]));
    t.test("days until higher: one day", || eq(days_until_higher(&[5]), vec![0]));
    t.test("days until higher: an equal price is not higher", || {
        eq_msg("[3, 3, 3]", days_until_higher(&[3, 3, 3]), vec![0, 0, 0]);
        eq_msg("[3, 3, 4]", days_until_higher(&[3, 3, 4]), vec![2, 1, 0]);
    });
    t.test("days until higher: falling prices all wait for the last day", || {
        eq(days_until_higher(&[5, 4, 3, 2, 1, 6]), vec![5, 4, 3, 2, 1, 0]);
    });
    t.test("days until higher: rising prices wait one day each", || {
        eq(days_until_higher(&[1, 2, 3, 4]), vec![1, 1, 1, 0]);
    });
    t.test("days until higher: matches brute force on 2,000 random prices", || {
        let prices = random_ints(2000, 11, 1, 50);
        same("days", &days_until_higher(&prices), &brute_days(&prices));
    });
    t.test("days until higher: 1,000,000 days within 2 s", || {
        let n = 1_000_000;
        let half = n / 2;
        let prices = valley(n);
        let expected: Vec<usize> = (0..n)
            .map(|i| if i == 0 || i == n - 1 { 0 } else if i < half { n - 2 * i } else { 1 })
            .collect();
        let got = within(2000, "1,000,000 days", || days_until_higher(&prices));
        same("days", &got, &expected);
    });

    t.test("rolling max: example from the prompt", || {
        eq(rolling_max(&[1, 3, -1, -3, 5, 3, 6, 7], 3), vec![3, 3, 5, 5, 6, 7]);
    });
    t.test("rolling max: a window of 1 returns the values", || {
        eq(rolling_max(&[4, -2, 7], 1), vec![4, -2, 7]);
    });
    t.test("rolling max: one window covers every value", || eq(rolling_max(&[4, -2, 7, 1], 4), vec![7]));
    t.test("rolling max: one value", || eq(rolling_max(&[7], 1), vec![7]));
    t.test("rolling max: repeated values", || {
        eq_msg("[5, 5, 1, 1], k = 2", rolling_max(&[5, 5, 1, 1], 2), vec![5, 5, 1]);
        eq_msg("[4, 4, 4, 2, 4], k = 3", rolling_max(&[4, 4, 4, 2, 4], 3), vec![4, 4, 4]);
    });
    t.test("rolling max: negative values", || eq(rolling_max(&[-5, -2, -8, -1], 2), vec![-2, -2, -1]));
    t.test("rolling max: matches brute force on 2,000 random values", || {
        let values = random_ints(2000, 23, -1000, 1000);
        for k in [1, 2, 3, 10, 100, 1999, 2000] {
            same(&format!("k = {k}"), &rolling_max(&values, k), &brute_rolling_max(&values, k));
        }
    });
    t.test("rolling max: 1,000,000 values, window 100,000, within 2 s", || {
        let (n, k) = (1_000_000, 100_000);
        let values = valley(n);
        // In a valley the max of a window is at one of its two ends.
        let expected: Vec<i64> = (0..=n - k).map(|i| values[i].max(values[i + k - 1])).collect();
        let got = within(2000, "1,000,000 values", || rolling_max(&values, k));
        same("maxes", &got, &expected);
    });

    t.test("largest rectangle: example from the prompt", || eq(largest_rectangle(&[2, 1, 5, 6, 2, 3]), 10));
    t.test("largest rectangle: no bars", || eq(largest_rectangle(&[]), 0));
    t.test("largest rectangle: one bar", || eq(largest_rectangle(&[7]), 7));
    t.test("largest rectangle: zero heights", || eq(largest_rectangle(&[0, 0, 0]), 0));
    t.test("largest rectangle: equal heights", || eq(largest_rectangle(&[3, 3, 3, 3]), 12));
    t.test("largest rectangle: rising and falling bars", || {
        eq_msg("rising", largest_rectangle(&[1, 2, 3, 4, 5]), 9);
        eq_msg("falling", largest_rectangle(&[5, 4, 3, 2, 1]), 9);
        eq_msg("[2, 4]", largest_rectangle(&[2, 4]), 4);
    });
    t.test("largest rectangle: a zero bar splits the chart", || {
        eq(largest_rectangle(&[4, 4, 0, 3, 3, 3]), 9);
    });
    t.test("largest rectangle: area past 2^31", || {
        eq(largest_rectangle(&[2_000_000_000, 2_000_000_000]), 4_000_000_000);
    });
    t.test("largest rectangle: matches brute force on 500 random bars", || {
        let heights: Vec<u32> = random_ints(500, 37, 0, 30).into_iter().map(|h| h as u32).collect();
        eq(largest_rectangle(&heights), brute_rectangle(&heights));
    });
    t.test("largest rectangle: 1,000,000 bars within 2 s", || {
        let heights: Vec<u32> = valley(1_000_000).into_iter().map(|h| h as u32).collect();
        eq(within(2000, "1,000,000 bars", || largest_rectangle(&heights)), 62_500_250_000);
    });
    t.run();
}
