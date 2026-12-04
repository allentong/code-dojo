from dojo import eq, run_tests, test, within
from solution import best_schedule, fewest_coins, ways_to_pay


def fewest_amount_zero() -> None:
    eq(fewest_coins([1, 5, 10], 0), 0)
    eq(fewest_coins([], 0), 0)


def fewest_standard() -> None:
    eq(fewest_coins([1, 5, 10, 25], 63), 6)
    eq(fewest_coins([25, 10, 5, 1], 30), 2)


def fewest_not_greedy() -> None:
    eq(fewest_coins([1, 3, 4], 6), 2)
    eq(fewest_coins([1, 5, 6, 9], 11), 2)
    eq(fewest_coins([6, 4], 8), 2)


def fewest_impossible() -> None:
    eq(fewest_coins([2], 3), -1)
    eq(fewest_coins([5, 10], 3), -1)
    eq(fewest_coins([], 7), -1)


def fewest_one_denomination() -> None:
    eq(fewest_coins([7], 7), 1)
    eq(fewest_coins([7], 700), 100)
    eq(fewest_coins([7], 701), -1)


def fewest_large() -> None:
    def both() -> None:
        eq(fewest_coins([83, 186, 408, 419], 10_000), 25)
        eq(fewest_coins([1, 7, 23, 89, 233, 611], 10_000), 20)

    within(2000, "two calls with amount 10,000", both)


def ways_amount_zero() -> None:
    eq(ways_to_pay([1, 2, 5], 0), 1)
    eq(ways_to_pay([], 0), 1)


def ways_small() -> None:
    eq(ways_to_pay([1, 2, 5], 5), 4)
    eq(ways_to_pay([2, 5, 3, 6], 10), 5)


def ways_order() -> None:
    eq(ways_to_pay([1, 2], 3), 2)
    eq(ways_to_pay([2, 1], 4), 3)


def ways_none() -> None:
    eq(ways_to_pay([2], 3), 0)
    eq(ways_to_pay([5, 10], 3), 0)
    eq(ways_to_pay([], 5), 0)


def ways_large() -> None:
    coins = [1, 2, 5, 10, 20, 50, 100, 200]
    ways = within(2000, "ways_to_pay with amount 10,000", lambda: ways_to_pay(coins, 10_000))
    eq(ways, 1_133_873_304_647_601)


def best_two_slots() -> None:
    eq(best_schedule([3, 9]), 9)
    eq(best_schedule([9, 3]), 9)


def best_skip_two() -> None:
    eq(best_schedule([5, 1, 1, 5]), 10)
    eq(best_schedule([2, 1, 1, 9, 1, 1, 9]), 20)


def best_zeros() -> None:
    eq(best_schedule([0, 0, 0]), 0)
    eq(best_schedule([0, 5, 0]), 5)


def best_above_2_31() -> None:
    eq(best_schedule([2_000_000_000, 1, 2_000_000_000, 1, 2_000_000_000]), 6_000_000_000)


def best_large() -> None:
    payouts = []
    state = 1
    for _ in range(1_000_000):
        state = state * 48271 % 2147483647
        payouts.append(state % 10_000)
    best = within(2000, "best_schedule on 1,000,000 slots", lambda: best_schedule(payouts))
    eq(best, 2_933_008_602)


test("fewest coins: amount 0 needs no coins", fewest_amount_zero)
test("fewest coins: standard coins in any order", fewest_standard)
test("fewest coins: largest coin first is not always best", fewest_not_greedy)
test("fewest coins: impossible amounts give -1", fewest_impossible)
test("fewest coins: one denomination", fewest_one_denomination)
test("fewest coins: amount 10,000 within 2 s", fewest_large)
test("ways to pay: amount 0 has exactly one way", ways_amount_zero)
test("ways to pay: small examples", ways_small)
test("ways to pay: the order of coins doesn't matter", ways_order)
test("ways to pay: no way to pay", ways_none)
test("ways to pay: amount 10,000 with eight coins (above 2^31) within 2 s", ways_large)
test("best schedule: no slots", lambda: eq(best_schedule([]), 0))
test("best schedule: one slot", lambda: eq(best_schedule([7]), 7))
test("best schedule: two slots take the larger", best_two_slots)
test("best schedule: every other slot", lambda: eq(best_schedule([2, 7, 9, 3, 1]), 12))
test("best schedule: skipping two slots in a row can win", best_skip_two)
test("best schedule: zero payouts", best_zeros)
test("best schedule: totals above 2^31", best_above_2_31)
test("best schedule: 1,000,000 slots within 2 s", best_large)

run_tests()
