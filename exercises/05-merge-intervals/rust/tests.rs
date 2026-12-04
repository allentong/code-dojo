mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn main() {
    let mut t = Suite::new();
    t.test("no intervals", || eq(merge(&[]), vec![]));
    t.test("single interval", || eq(merge(&[(1, 3)]), vec![(1, 3)]));
    t.test("overlapping intervals merge", || {
        eq(merge(&[(1, 3), (2, 6), (8, 10), (15, 18)]), vec![(1, 6), (8, 10), (15, 18)])
    });
    t.test("touching intervals merge", || eq(merge(&[(1, 4), (4, 5)]), vec![(1, 5)]));
    t.test("a gap stays a gap", || eq(merge(&[(1, 2), (3, 4)]), vec![(1, 2), (3, 4)]));
    t.test("contained intervals disappear", || eq(merge(&[(1, 10), (2, 3), (4, 5)]), vec![(1, 10)]));
    t.test("unsorted input", || {
        eq(merge(&[(8, 9), (1, 3), (2, 4), (6, 7)]), vec![(1, 4), (6, 7), (8, 9)])
    });
    t.test("duplicate intervals", || eq(merge(&[(2, 3), (2, 3)]), vec![(2, 3)]));
    t.test("negative and zero-width intervals", || {
        eq(merge(&[(-5, -1), (-1, -1), (0, 0)]), vec![(-5, -1), (0, 0)])
    });
    t.test("chain of touching intervals", || {
        eq(merge(&[(1, 2), (2, 3), (3, 4), (4, 5)]), vec![(1, 5)])
    });
    t.test("many disjoint intervals come back sorted", || {
        let input: Vec<(i64, i64)> = (0..10_000).rev().map(|i| (2 * i, 2 * i)).collect();
        let expected: Vec<(i64, i64)> = (0..10_000).map(|i| (2 * i, 2 * i)).collect();
        let got = merge(&input);
        eq_msg("number of intervals", got.len(), expected.len());
        check(got == expected, "intervals should come back sorted by start and unmerged");
    });
    t.test("10,000 shuffled intervals merge into one", || {
        // j * 7919 % n visits every i in 0..n once because 7919 is prime.
        let n = 10_000;
        let input: Vec<(i64, i64)> = (0..n).map(|j| j * 7919 % n).map(|i| (i, i + 1)).collect();
        eq(within(2000, "merging 10,000 intervals", || merge(&input)), vec![(0, n)]);
    });
    t.run();
}
