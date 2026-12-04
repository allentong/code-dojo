from dojo import eq, expect_raises, run_tests, test, within
from solution import SplitError, format_cents, split


def equal_weights() -> None:
    eq(split(1000, [1, 1]), [500, 500])
    eq(split(10000, [1, 1, 1, 1]), [2500, 2500, 2500, 2500])


def zero_weights() -> None:
    eq(split(1000, [0, 3, 1]), [0, 750, 250])
    eq(split(10, [0, 1, 1, 0]), [0, 5, 5, 0])


def no_positive_weight() -> None:
    expect_raises(SplitError, lambda: split(100, [0, 0]))
    expect_raises(SplitError, lambda: split(100, []))


def shares_add_up() -> None:
    cases = [(7, [1, 1, 1]), (-7, [1, 1, 1]), (100, [1, 2]), (-999, [3, 5, 7]), (123457, [2, 3, 5, 7, 11])]
    for total, weights in cases:
        eq(sum(split(total, weights)), total, f"sum of split({total}, {weights})")


def fewer_cents_than_people() -> None:
    eq(split(3, [1, 1, 1, 1, 1]), [1, 1, 1, 0, 0])
    eq(split(100, [1, 1, 1]), [34, 33, 33])


def equal_remainders() -> None:
    eq(split(10, [2, 1, 1]), [5, 3, 2])
    eq(split(13, [2, 1, 1, 1]), [5, 3, 3, 2])


def percentages() -> None:
    eq(split(100, [71, 29]), [71, 29])
    eq(split(100, [17, 29, 54]), [17, 29, 54])


def negative_refund() -> None:
    eq(split(-100, [1, 1, 1]), [-34, -33, -33])
    eq(split(-100, [1, 2]), [-33, -67])


def negative_mirror() -> None:
    eq(split(-13, [2, 1, 1, 1]), [-5, -3, -3, -2])
    eq(split(-101, [1, 1]), [-51, -50])
    eq(split(-10, [1, 2, 4]), [-1, -3, -6])


def format_groups() -> None:
    eq(format_cents(1_234_567), "$12,345.67")
    eq(format_cents(99_999), "$999.99")
    eq(format_cents(100_000_099), "$1,000,000.99")
    eq(format_cents(123_456_789_012), "$1,234,567,890.12")


def format_two_digits() -> None:
    eq(format_cents(5), "$0.05")
    eq(format_cents(0), "$0.00")
    eq(format_cents(1205), "$12.05")
    eq(format_cents(100_000), "$1,000.00")


def format_minus_sign() -> None:
    eq(format_cents(-5), "-$0.05")
    eq(format_cents(-100_000), "-$1,000.00")
    eq(format_cents(-1_234_567), "-$12,345.67")


def many_weights() -> None:
    weights = [i * 7919 % 1000 for i in range(200_000)]
    shares = within(1000, "split among 200,000 weights", lambda: split(1_234_567_891, weights))
    eq(sum(shares), 1_234_567_891, "sum of shares")
    checksum = 0
    for i, share in enumerate(shares, start=1):
        checksum = (checksum + share * i) % 1_000_000_007
    eq([shares[1], shares[199_999], checksum], [11_357, 1001, 321_315_332], "shares[1], shares[199999] and checksum")


test("equal weights split evenly", equal_weights)
test("a single weight takes the whole total", lambda: eq(split(999, [5]), [999]))
test("zero weights get nothing", zero_weights)
test("a zero total gives zero shares", lambda: eq(split(0, [1, 2, 3]), [0, 0, 0]))
test("no positive weight is an error", no_positive_weight)
test("shares always add up to the total", shares_add_up)
test("fewer cents than people", fewer_cents_than_people)
test("the leftover cent goes to the largest remainder", lambda: eq(split(100, [1, 2]), [33, 67]))
test("leftover cents go to the largest remainders first", lambda: eq(split(10, [1, 2, 4]), [1, 3, 6]))
test("equal remainders go to the lower index", equal_remainders)
test("percentages of a dollar split exactly", percentages)
test("large totals split exactly", lambda: eq(split(10_000_000_000, [31, 69]), [3_100_000_000, 6_900_000_000]))
test("a negative total splits like a refund", negative_refund)
test("a negative total mirrors the positive split", negative_mirror)
test("formatCents groups thousands with commas", format_groups)
test("formatCents always shows two cent digits", format_two_digits)
test("formatCents puts the minus sign before the dollar sign", format_minus_sign)
test("200,000 weights within 1 second", many_weights)

run_tests()
