mod dojo;
mod solution;

use dojo::*;
use solution::*;

const XS: [i64; 6] = [1, 3, 3, 3, 7, 9];

fn main() {
    let mut t = Suite::new();
    t.test("empty slice returns 0", || eq(lower_bound(&[], 5), 0));
    t.test("single element", || {
        eq_msg("target 4", lower_bound(&[5], 4), 0);
        eq_msg("target 5", lower_bound(&[5], 5), 0);
        eq_msg("target 6", lower_bound(&[5], 6), 1);
    });
    t.test("target below every element", || eq(lower_bound(&XS, 0), 0));
    t.test("target above every element returns the length", || eq(lower_bound(&XS, 10), 6));
    t.test("duplicates return the first match", || eq(lower_bound(&XS, 3), 1));
    t.test("target between elements", || {
        eq_msg("target 4", lower_bound(&XS, 4), 4);
        eq_msg("target 8", lower_bound(&XS, 8), 5);
    });
    t.test("all elements equal", || {
        let xs = [2, 2, 2, 2];
        eq_msg("target 1", lower_bound(&xs, 1), 0);
        eq_msg("target 2", lower_bound(&xs, 2), 0);
        eq_msg("target 3", lower_bound(&xs, 3), 4);
    });
    t.test("negative numbers", || {
        let xs = [-10, -5, 0, 5, 10];
        eq_msg("target -7", lower_bound(&xs, -7), 1);
        eq_msg("target -10", lower_bound(&xs, -10), 0);
        eq_msg("target 11", lower_bound(&xs, 11), 5);
    });
    t.test("every target against even numbers", || {
        let xs: Vec<i64> = (0..10).map(|i| 2 * i).collect();
        for target in -1..=20 {
            eq_msg(&format!("target {target}"), lower_bound(&xs, target), ((target + 1) / 2) as usize);
        }
    });
    t.test("200,000 lookups in 1,000,000 elements", || {
        let xs: Vec<i64> = (0..1_000_000).map(|i| 2 * i).collect();
        within(2000, "200,000 lookups", || {
            for j in 0..200_000i64 {
                let q = j * 7919 % 2_000_001;
                let expected = ((q + 1) / 2) as usize;
                let got = lower_bound(&xs, q);
                if got != expected {
                    fail(format!("target {q}: expected {expected}, got {got}"));
                }
            }
        });
    });
    t.run();
}
