mod dojo;
mod solution;

use dojo::*;
use solution::*;

/// Sends one user's requests in order and returns each decision.
fn decide(limiter: &mut RateLimiter, user: &str, times: &[i64]) -> Vec<bool> {
    times.iter().map(|&now| limiter.allow(user, now)).collect()
}

const EPOCH: i64 = 1_700_000_000_000;

fn main() {
    let mut t = Suite::new();
    t.test("unique run: empty string", || eq(longest_unique_run(""), 0));
    t.test("unique run: one character", || eq(longest_unique_run("a"), 1));
    t.test("unique run: all the same character", || eq(longest_unique_run("bbbbb"), 1));
    t.test("unique run: classic examples", || {
        eq_msg("abcabcbb", longest_unique_run("abcabcbb"), 3);
        eq_msg("pwwkew", longest_unique_run("pwwkew"), 3);
    });
    t.test("unique run: the whole string", || eq(longest_unique_run("abcdef"), 6));
    t.test("unique run: a repeat from before the window doesn't shrink it", || {
        eq_msg("abba", longest_unique_run("abba"), 2);
        eq_msg("tmmzuxt", longest_unique_run("tmmzuxt"), 5);
    });
    t.test("unique run: spaces and punctuation are characters", || {
        eq_msg("ab, cd!", longest_unique_run("ab, cd!"), 7);
        eq_msg("hi there", longest_unique_run("hi there"), 6);
    });
    t.test("unique run: case matters", || {
        eq_msg("aA", longest_unique_run("aA"), 2);
        eq_msg("abcABCabc", longest_unique_run("abcABCabc"), 6);
    });

    t.test("busiest window: no timestamps", || eq(busiest_window(&[], 1000), 0));
    t.test("busiest window: one timestamp", || eq(busiest_window(&[5], 10), 1));
    t.test("busiest window: everything in one window", || eq(busiest_window(&[0, 100, 200, 300], 1000), 4));
    t.test("busiest window: the end of the window is excluded", || {
        eq_msg("[0, 1000]", busiest_window(&[0, 1000], 1000), 1);
        eq_msg("[0, 999]", busiest_window(&[0, 999], 1000), 2);
    });
    t.test("busiest window: repeated timestamps", || {
        eq_msg("[7, 7, 7, 7]", busiest_window(&[7, 7, 7, 7], 1), 4);
        eq_msg("[1, 1, 2, 2, 2, 3]", busiest_window(&[1, 1, 2, 2, 2, 3], 1), 3);
    });
    t.test("busiest window: the busiest stretch is in the middle", || {
        let ts = [0, 10, 500, 510, 520, 530, 2000];
        eq_msg("window_ms 100", busiest_window(&ts, 100), 4);
        eq_msg("window_ms 30", busiest_window(&ts, 30), 3);
    });
    t.test("busiest window: epoch milliseconds", || {
        eq(busiest_window(&[EPOCH, EPOCH + 500, EPOCH + 1000, EPOCH + 1200], 1000), 3);
    });
    t.test("busiest window: a burst after a quiet stretch", || {
        eq(busiest_window(&[0, 5000, 5001, 5002, 9000], 10), 3);
    });

    t.test("limiter: allows up to the limit", || {
        eq(decide(&mut RateLimiter::new(3, 1000), "ada", &[0, 1, 2, 3]), vec![true, true, true, false]);
    });
    t.test("limiter: the oldest request leaves the window", || {
        eq(
            decide(&mut RateLimiter::new(2, 1000), "ada", &[0, 500, 999, 1000, 1001, 1500]),
            vec![true, true, false, true, false, true],
        );
    });
    t.test("limiter: denied requests don't count", || {
        eq(
            decide(&mut RateLimiter::new(1, 100), "ada", &[0, 50, 99, 100, 150, 199, 200]),
            vec![true, false, false, true, false, false, true],
        );
    });
    t.test("limiter: users are independent", || {
        let mut limiter = RateLimiter::new(1, 1000);
        eq_msg("ada at 0", limiter.allow("ada", 0), true);
        eq_msg("grace at 0", limiter.allow("grace", 0), true);
        eq_msg("ada at 1", limiter.allow("ada", 1), false);
        eq_msg("linus at 1", limiter.allow("linus", 1), true);
        eq_msg("grace at 2", limiter.allow("grace", 2), false);
    });
    t.test("limiter: several calls at the same time", || {
        eq(
            decide(&mut RateLimiter::new(2, 10), "ada", &[5, 5, 5, 14, 15, 15, 15]),
            vec![true, true, false, false, true, true, false],
        );
    });
    t.test("limiter: a 1 ms window", || {
        eq(decide(&mut RateLimiter::new(1, 1), "ada", &[0, 0, 1, 1, 2]), vec![true, false, true, false, true]);
    });
    t.test("limiter: a long idle gap clears everything", || {
        eq(
            decide(&mut RateLimiter::new(3, 1000), "ada", &[0, 1, 2, 3, 1_000_000, 1_000_000, 1_000_000, 1_000_000]),
            vec![true, true, true, false, true, true, true, false],
        );
    });
    t.test("limiter: epoch milliseconds", || {
        let times = [EPOCH, EPOCH + 1, EPOCH + 2, EPOCH + 60_000, EPOCH + 60_001, EPOCH + 60_002];
        eq(decide(&mut RateLimiter::new(2, 60_000), "ada", &times), vec![true, true, false, true, true, false]);
    });
    t.test("limiter: separate limiters keep separate state", || {
        let mut first = RateLimiter::new(1, 1000);
        let mut second = RateLimiter::new(1, 1000);
        eq_msg("first limiter at 0", first.allow("ada", 0), true);
        eq_msg("second limiter at 0", second.allow("ada", 0), true);
        eq_msg("first limiter at 1", first.allow("ada", 1), false);
    });

    t.test("unique run: large input", || {
        // A cycle of 90 characters, with 3 and then 2 other characters planted.
        let s: String = (0..1_000_000u32)
            .map(|i| {
                let code = match i {
                    300_000..=300_002 => 32 + (i - 300_000),
                    700_000..=700_001 => 35 + (i - 700_000),
                    _ => 37 + i % 90,
                };
                char::from_u32(code).unwrap()
            })
            .collect();
        eq(within(1000, "longest_unique_run on 1,000,000 characters", || longest_unique_run(&s)), 93);
    });
    t.test("busiest window: large input", || {
        let mut timestamps = Vec::with_capacity(1_000_000);
        let (mut state, mut t) = (1i64, EPOCH);
        for _ in 0..1_000_000 {
            timestamps.push(t);
            state = state * 48_271 % 2_147_483_647;
            t += state % 7;
        }
        eq(within(1000, "busiest_window on 1,000,000 timestamps", || busiest_window(&timestamps, 60_000)), 20_270);
    });
    t.test("limiter: large workload with one busy user", || {
        let names: Vec<String> = (0..20_000).map(|k| format!("u{k}")).collect();
        let mut limiter = RateLimiter::new(500, 1000);
        let (mut allowed, mut hot_allowed) = (0, 0);
        within(1000, "300,000 calls", || {
            for i in 0..300_000i64 {
                // Two of every three calls are from one busy user; the rest spread over 20,000 users.
                let hot = i % 3 != 0;
                let user = if hot { "hot" } else { &names[(i * 7919 % 20_000) as usize] };
                if limiter.allow(user, i) {
                    allowed += 1;
                    if hot {
                        hot_allowed += 1;
                    }
                }
            }
        });
        eq_msg("allowed calls", allowed, 250_000);
        eq_msg("allowed calls from the busy user", hot_allowed, 150_000);
    });
    t.run();
}
