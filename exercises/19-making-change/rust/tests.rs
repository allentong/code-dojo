mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn main() {
    let mut t = Suite::new();
    t.test("fewest coins: amount 0 needs no coins", || {
        eq(fewest_coins(&[1, 5, 10], 0), 0);
        eq(fewest_coins(&[], 0), 0);
    });
    t.test("fewest coins: standard coins in any order", || {
        eq(fewest_coins(&[1, 5, 10, 25], 63), 6);
        eq(fewest_coins(&[25, 10, 5, 1], 30), 2);
    });
    t.test("fewest coins: largest coin first is not always best", || {
        eq(fewest_coins(&[1, 3, 4], 6), 2);
        eq(fewest_coins(&[1, 5, 6, 9], 11), 2);
        eq(fewest_coins(&[6, 4], 8), 2);
    });
    t.test("fewest coins: impossible amounts give -1", || {
        eq(fewest_coins(&[2], 3), -1);
        eq(fewest_coins(&[5, 10], 3), -1);
        eq(fewest_coins(&[], 7), -1);
    });
    t.test("fewest coins: one denomination", || {
        eq(fewest_coins(&[7], 7), 1);
        eq(fewest_coins(&[7], 700), 100);
        eq(fewest_coins(&[7], 701), -1);
    });
    t.test("fewest coins: amount 10,000 within 2 s", || {
        within(2000, "two calls with amount 10,000", || {
            eq(fewest_coins(&[83, 186, 408, 419], 10_000), 25);
            eq(fewest_coins(&[1, 7, 23, 89, 233, 611], 10_000), 20);
        });
    });
    t.test("ways to pay: amount 0 has exactly one way", || {
        eq(ways_to_pay(&[1, 2, 5], 0), 1);
        eq(ways_to_pay(&[], 0), 1);
    });
    t.test("ways to pay: small examples", || {
        eq(ways_to_pay(&[1, 2, 5], 5), 4);
        eq(ways_to_pay(&[2, 5, 3, 6], 10), 5);
    });
    t.test("ways to pay: the order of coins doesn't matter", || {
        eq(ways_to_pay(&[1, 2], 3), 2);
        eq(ways_to_pay(&[2, 1], 4), 3);
    });
    t.test("ways to pay: no way to pay", || {
        eq(ways_to_pay(&[2], 3), 0);
        eq(ways_to_pay(&[5, 10], 3), 0);
        eq(ways_to_pay(&[], 5), 0);
    });
    t.test("ways to pay: amount 10,000 with eight coins (above 2^31) within 2 s", || {
        let ways = within(2000, "ways_to_pay with amount 10,000", || {
            ways_to_pay(&[1, 2, 5, 10, 20, 50, 100, 200], 10_000)
        });
        eq(ways, 1_133_873_304_647_601);
    });
    t.test("best schedule: no slots", || eq(best_schedule(&[]), 0));
    t.test("best schedule: one slot", || eq(best_schedule(&[7]), 7));
    t.test("best schedule: two slots take the larger", || {
        eq(best_schedule(&[3, 9]), 9);
        eq(best_schedule(&[9, 3]), 9);
    });
    t.test("best schedule: every other slot", || eq(best_schedule(&[2, 7, 9, 3, 1]), 12));
    t.test("best schedule: skipping two slots in a row can win", || {
        eq(best_schedule(&[5, 1, 1, 5]), 10);
        eq(best_schedule(&[2, 1, 1, 9, 1, 1, 9]), 20);
    });
    t.test("best schedule: zero payouts", || {
        eq(best_schedule(&[0, 0, 0]), 0);
        eq(best_schedule(&[0, 5, 0]), 5);
    });
    t.test("best schedule: totals above 2^31", || {
        eq(best_schedule(&[2_000_000_000, 1, 2_000_000_000, 1, 2_000_000_000]), 6_000_000_000);
    });
    t.test("best schedule: 1,000,000 slots within 2 s", || {
        let mut state: i64 = 1;
        let payouts: Vec<i64> = (0..1_000_000)
            .map(|_| {
                state = state * 48_271 % 2_147_483_647;
                state % 10_000
            })
            .collect();
        let best = within(2000, "best_schedule on 1,000,000 slots", || best_schedule(&payouts));
        eq(best, 2_933_008_602);
    });
    t.run();
}
