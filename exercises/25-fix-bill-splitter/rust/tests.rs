mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn main() {
    let mut t = Suite::new();
    t.test("equal weights split evenly", || {
        eq(split(1000, &[1, 1]), Ok(vec![500, 500]));
        eq(split(10000, &[1, 1, 1, 1]), Ok(vec![2500, 2500, 2500, 2500]));
    });
    t.test("a single weight takes the whole total", || eq(split(999, &[5]), Ok(vec![999])));
    t.test("zero weights get nothing", || {
        eq(split(1000, &[0, 3, 1]), Ok(vec![0, 750, 250]));
        eq(split(10, &[0, 1, 1, 0]), Ok(vec![0, 5, 5, 0]));
    });
    t.test("a zero total gives zero shares", || eq(split(0, &[1, 2, 3]), Ok(vec![0, 0, 0])));
    t.test("no positive weight is an error", || {
        eq(split(100, &[0, 0]), Err(SplitError::NoWeight));
        eq(split(100, &[]), Err(SplitError::NoWeight));
    });
    t.test("shares always add up to the total", || {
        let cases: [(i64, &[u32]); 5] =
            [(7, &[1, 1, 1]), (-7, &[1, 1, 1]), (100, &[1, 2]), (-999, &[3, 5, 7]), (123_457, &[2, 3, 5, 7, 11])];
        for (total, weights) in cases {
            let sum = split(total, weights).map(|shares| shares.iter().sum::<i64>());
            eq_msg(&format!("sum of split({total}, {weights:?})"), sum, Ok(total));
        }
    });
    t.test("fewer cents than people", || {
        eq(split(3, &[1, 1, 1, 1, 1]), Ok(vec![1, 1, 1, 0, 0]));
        eq(split(100, &[1, 1, 1]), Ok(vec![34, 33, 33]));
    });
    t.test("the leftover cent goes to the largest remainder", || eq(split(100, &[1, 2]), Ok(vec![33, 67])));
    t.test("leftover cents go to the largest remainders first", || eq(split(10, &[1, 2, 4]), Ok(vec![1, 3, 6])));
    t.test("equal remainders go to the lower index", || {
        eq(split(10, &[2, 1, 1]), Ok(vec![5, 3, 2]));
        eq(split(13, &[2, 1, 1, 1]), Ok(vec![5, 3, 3, 2]));
    });
    t.test("percentages of a dollar split exactly", || {
        eq(split(100, &[71, 29]), Ok(vec![71, 29]));
        eq(split(100, &[17, 29, 54]), Ok(vec![17, 29, 54]));
    });
    t.test("large totals split exactly", || {
        eq(split(10_000_000_000, &[31, 69]), Ok(vec![3_100_000_000, 6_900_000_000]))
    });
    t.test("a negative total splits like a refund", || {
        eq(split(-100, &[1, 1, 1]), Ok(vec![-34, -33, -33]));
        eq(split(-100, &[1, 2]), Ok(vec![-33, -67]));
    });
    t.test("a negative total mirrors the positive split", || {
        eq(split(-13, &[2, 1, 1, 1]), Ok(vec![-5, -3, -3, -2]));
        eq(split(-101, &[1, 1]), Ok(vec![-51, -50]));
        eq(split(-10, &[1, 2, 4]), Ok(vec![-1, -3, -6]));
    });
    t.test("formatCents groups thousands with commas", || {
        eq(format_cents(1_234_567), "$12,345.67".to_string());
        eq(format_cents(99_999), "$999.99".to_string());
        eq(format_cents(100_000_099), "$1,000,000.99".to_string());
        eq(format_cents(123_456_789_012), "$1,234,567,890.12".to_string());
    });
    t.test("formatCents always shows two cent digits", || {
        eq(format_cents(5), "$0.05".to_string());
        eq(format_cents(0), "$0.00".to_string());
        eq(format_cents(1205), "$12.05".to_string());
        eq(format_cents(100_000), "$1,000.00".to_string());
    });
    t.test("formatCents puts the minus sign before the dollar sign", || {
        eq(format_cents(-5), "-$0.05".to_string());
        eq(format_cents(-100_000), "-$1,000.00".to_string());
        eq(format_cents(-1_234_567), "-$12,345.67".to_string());
    });
    t.test("200,000 weights within 1 second", || {
        let weights: Vec<u32> = (0..200_000u32).map(|i| i * 7919 % 1000).collect();
        let shares = within(1000, "split among 200,000 weights", || split(1_234_567_891, &weights))
            .unwrap_or_else(|e| fail(format!("expected shares, got {e:?}")));
        eq_msg("sum of shares", shares.iter().sum::<i64>(), 1_234_567_891);
        let checksum = shares.iter().zip(1i64..).fold(0, |acc, (&share, i)| (acc + share * i) % 1_000_000_007);
        eq_msg("shares[1], shares[199999] and checksum", (shares[1], shares[199_999], checksum), (11_357, 1001, 321_315_332));
    });
    t.run();
}
