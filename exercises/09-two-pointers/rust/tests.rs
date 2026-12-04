mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn main() {
    let mut t = Suite::new();
    t.test("reconcile: both lists empty", || eq(reconcile(&[], &[]), (vec![], vec![])));
    t.test("reconcile: one list empty", || {
        eq(reconcile(&[1, 2, 3], &[]), (vec![1, 2, 3], vec![]));
        eq(reconcile(&[], &[4, 5]), (vec![], vec![4, 5]));
    });
    t.test("reconcile: identical lists", || eq(reconcile(&[2, 4, 6], &[2, 4, 6]), (vec![], vec![])));
    t.test("reconcile: interleaved ids", || {
        eq(reconcile(&[1, 3, 5, 7], &[2, 3, 6, 7, 9]), (vec![1, 5], vec![2, 6, 9]));
    });
    t.test("reconcile: leftovers after one list runs out", || {
        eq(reconcile(&[10, 20, 30, 40, 50], &[20]), (vec![10, 30, 40, 50], vec![]));
        eq(reconcile(&[5], &[1, 2, 3, 5, 8, 13]), (vec![], vec![1, 2, 3, 8, 13]));
    });
    t.test("reconcile: disjoint ranges", || {
        eq(reconcile(&[1, 2, 3], &[7, 8, 9]), (vec![1, 2, 3], vec![7, 8, 9]));
        eq(reconcile(&[7, 8, 9], &[1, 2, 3]), (vec![7, 8, 9], vec![1, 2, 3]));
    });
    t.test("reconcile: single ids", || {
        eq(reconcile(&[4], &[4]), (vec![], vec![]));
        eq(reconcile(&[4], &[5]), (vec![4], vec![5]));
    });

    t.test("pairs: fewer than two amounts", || {
        eq(count_pairs_at_most(&[], 100), 0);
        eq(count_pairs_at_most(&[5], 100), 0);
    });
    t.test("pairs: small example", || eq(count_pairs_at_most(&[1, 2, 3, 4, 5], 6), 6));
    t.test("pairs: every pair fits", || eq(count_pairs_at_most(&[1, 2, 3, 4], 100), 6));
    t.test("pairs: no pair fits", || eq(count_pairs_at_most(&[10, 20, 30], 15), 0));
    t.test("pairs: repeated amounts count by index", || {
        eq_msg("limit 4", count_pairs_at_most(&[2, 2, 2, 2], 4), 6);
        eq_msg("limit 3", count_pairs_at_most(&[2, 2, 2, 2], 3), 0);
    });
    t.test("pairs: negative amounts", || {
        let amounts = [-5, -2, 0, 3, 7];
        eq_msg("limit 1", count_pairs_at_most(&amounts, 1), 5);
        eq_msg("limit -7", count_pairs_at_most(&amounts, -7), 1);
        eq_msg("limit -8", count_pairs_at_most(&amounts, -8), 0);
    });
    t.test("pairs: an amount is never paired with itself", || {
        eq_msg("[1, 5] limit 2", count_pairs_at_most(&[1, 5], 2), 0);
        eq_msg("[3, 3] limit 6", count_pairs_at_most(&[3, 3], 6), 1);
    });
    t.test("pairs: a sum equal to the limit counts", || {
        eq_msg("limit 0", count_pairs_at_most(&[-3, 3], 0), 1);
        eq_msg("limit -1", count_pairs_at_most(&[-3, 3], -1), 0);
    });

    t.test("reconcile: large lists in one pass", || {
        let n = 1_000_000;
        let a: Vec<i32> = (0..n).map(|i| 2 * i).collect();
        let b: Vec<i32> = (0..n).map(|i| 3 * i).collect();
        let only_in_a: Vec<i32> = a.iter().copied().filter(|x| x % 3 != 0).collect();
        let only_in_b: Vec<i32> = b.iter().copied().filter(|&x| x % 2 != 0 || x >= 2 * n).collect();
        let result = within(1000, "reconcile on 1,000,000 ids each", || reconcile(&a, &b));
        eq_msg("only_in_a length", result.0.len(), only_in_a.len());
        eq_msg("only_in_b length", result.1.len(), only_in_b.len());
        check(result == (only_in_a, only_in_b), "the lengths match but some ids differ");
    });
    t.test("pairs: large input, more than 2^31 pairs", || {
        // -50,000 to 49,999, each twice.
        let amounts: Vec<i64> = (0..200_000).map(|i| i / 2 - 50_000).collect();
        let count = within(1000, "count_pairs_at_most on 200,000 amounts", || count_pairs_at_most(&amounts, 10));
        eq(count, 10_002_249_862);
    });
    t.run();
}
