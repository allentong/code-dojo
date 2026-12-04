mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn next(state: i64) -> i64 {
    state * 48_271 % 2_147_483_647
}

/// n seeded pseudo-random integers in [lo, hi], the same in every language.
fn random_ints(n: usize, seed: i64, lo: i64, hi: i64) -> Vec<i64> {
    let mut state = seed;
    (0..n)
        .map(|_| {
            state = next(state);
            lo + state % (hi - lo + 1)
        })
        .collect()
}

/// Amounts that move the balance between the levels 0, 100, ..., 600, so many
/// periods net to 0 and the counts pass 2^31.
fn bounded_walk(n: usize, seed: i64) -> Vec<i64> {
    let (mut state, mut level) = (seed, 0);
    (0..n)
        .map(|_| {
            state = next(state);
            let next_level = state % 7 * 100;
            let amount = next_level - level;
            level = next_level;
            amount
        })
        .collect()
}

fn brute_count(amounts: &[i64], k: i64) -> u64 {
    let mut count = 0;
    for i in 0..amounts.len() {
        let mut sum = 0;
        for &a in &amounts[i..] {
            sum += a;
            if sum == k {
                count += 1;
            }
        }
    }
    count
}

fn brute_longest(amounts: &[i64]) -> usize {
    let mut best = 0;
    for i in 0..amounts.len() {
        let mut sum = 0;
        for (j, &a) in amounts.iter().enumerate().skip(i) {
            sum += a;
            if sum == 0 {
                best = best.max(j - i + 1);
            }
        }
    }
    best
}

fn random_ledgers() -> Vec<Vec<i64>> {
    [3, 4, 5].iter().map(|&seed| random_ints(300, seed, -3, 3).iter().map(|x| x * 100).collect()).collect()
}

fn main() {
    let mut t = Suite::new();
    t.test("net: example from the prompt", || {
        let flows = Flows::new(&[500, -200, 300, -1000, 250]);
        eq_msg("net(0, 5)", flows.net(0, 5), -150);
        eq_msg("net(1, 3)", flows.net(1, 3), 100);
        eq_msg("net(0, 1)", flows.net(0, 1), 500);
        eq_msg("net(4, 5)", flows.net(4, 5), 250);
    });
    t.test("net: empty ranges are 0", || {
        let flows = Flows::new(&[500, -200, 300]);
        for i in 0..=3 {
            eq_msg(&format!("net({i}, {i})"), flows.net(i, i), 0);
        }
    });
    t.test("net: empty ledger", || eq(Flows::new(&[]).net(0, 0), 0));
    t.test("net: single day", || {
        let flows = Flows::new(&[-750]);
        eq_msg("net(0, 1)", flows.net(0, 1), -750);
        eq_msg("net(1, 1)", flows.net(1, 1), 0);
    });
    t.test("net: totals past 2^31", || {
        let flows = Flows::new(&[2_000_000_000, 2_000_000_000, 2_000_000_000, -1]);
        eq_msg("net(0, 3)", flows.net(0, 3), 6_000_000_000);
        eq_msg("net(1, 4)", flows.net(1, 4), 3_999_999_999);
    });
    t.test("net: 1,000,000 queries on 100,000 days within 2 s", || {
        let n = 100_000;
        let amounts = random_ints(n, 5, -10_000, 10_000);
        let total = within(2000, "building and 1,000,000 queries", || {
            let flows = Flows::new(&amounts);
            let (mut state, mut sum) = (99, 0);
            for _ in 0..1_000_000 {
                state = next(state);
                let a = (state % (n as i64 + 1)) as usize;
                state = next(state);
                let b = (state % (n as i64 + 1)) as usize;
                sum += flows.net(a.min(b), a.max(b));
            }
            sum
        });
        eq_msg("sum of all answers", total, -419_009_883_658);
    });

    t.test("periods with net: example from the prompt", || {
        eq(count_periods_with_net(&[100, -100, 100, -100], 0), 4);
    });
    t.test("periods with net: no days", || eq(count_periods_with_net(&[], 0), 0));
    t.test("periods with net: one day", || {
        eq_msg("k = 500", count_periods_with_net(&[500], 500), 1);
        eq_msg("k = 0", count_periods_with_net(&[500], 0), 0);
    });
    t.test("periods with net: periods that start on day 0", || {
        eq(count_periods_with_net(&[300, 200, -500, 500], 500), 3);
    });
    t.test("periods with net: negative amounts", || eq(count_periods_with_net(&[100, -100, 100], 100), 3));
    t.test("periods with net: negative target", || {
        eq(count_periods_with_net(&[-100, -200, 300, -300], -300), 3);
    });
    t.test("periods with net: every run of zero days counts", || {
        eq(count_periods_with_net(&[0, 0, 0, 0], 0), 10);
    });
    t.test("periods with net: matches brute force on random ledgers", || {
        for (i, amounts) in random_ledgers().iter().enumerate() {
            for k in [0, 100, -200, 700] {
                eq_msg(&format!("ledger {i}, k = {k}"), count_periods_with_net(amounts, k), brute_count(amounts, k));
            }
        }
    });
    t.test("periods with net: 200,000 days within 2 s", || {
        let walk = bounded_walk(200_000, 7);
        let drift = random_ints(200_000, 13, -500, 1000);
        let counts = within(2000, "three counts over 200,000 days", || {
            [count_periods_with_net(&walk, 0), count_periods_with_net(&walk, 300), count_periods_with_net(&drift, 1500)]
        });
        eq_msg("bounded walk, k = 0", counts[0], 2_857_086_211);
        eq_msg("bounded walk, k = 300", counts[1], 1_634_301_110);
        eq_msg("random amounts, k = 1500", counts[2], 829);
    });

    t.test("break-even: example from the prompt", || eq(longest_break_even(&[300, -100, -200, 500, -500, 100]), 5));
    t.test("break-even: no days", || eq(longest_break_even(&[]), 0));
    t.test("break-even: no run sums to 0", || eq(longest_break_even(&[100, 200]), 0));
    t.test("break-even: one zero day", || {
        eq_msg("[0]", longest_break_even(&[0]), 1);
        eq_msg("[100, 0, 100]", longest_break_even(&[100, 0, 100]), 1);
    });
    t.test("break-even: the whole ledger", || eq(longest_break_even(&[100, -100]), 2));
    t.test("break-even: a run in the middle", || eq(longest_break_even(&[500, 100, -100, 200, -200]), 4));
    t.test("break-even: keeps the earliest start", || eq(longest_break_even(&[100, -100, 100, -100]), 4));
    t.test("break-even: matches brute force on random ledgers", || {
        for (i, amounts) in random_ledgers().iter().enumerate() {
            eq_msg(&format!("ledger {i}"), longest_break_even(amounts), brute_longest(amounts));
        }
    });
    t.test("break-even: 200,000 days within 2 s", || {
        let drift = random_ints(200_000, 17, -1000, 1200);
        let walk = bounded_walk(200_000, 7);
        let lengths = within(2000, "two ledgers of 200,000 days", || [longest_break_even(&drift), longest_break_even(&walk)]);
        eq_msg("random amounts", lengths[0], 531);
        eq_msg("bounded walk", lengths[1], 199_997);
    });
    t.run();
}
