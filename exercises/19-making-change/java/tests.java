public class Main extends Dojo {
    static int fewest(int amount, int... coins) {
        return Solution.fewestCoins(coins, amount);
    }

    static long ways(int amount, int... coins) {
        return Solution.waysToPay(coins, amount);
    }

    static long best(long... payouts) {
        return Solution.bestSchedule(payouts);
    }

    public static void main(String[] args) {
        test("fewest coins: amount 0 needs no coins", () -> {
            eq(fewest(0, 1, 5, 10), 0);
            eq(fewest(0), 0);
        });
        test("fewest coins: standard coins in any order", () -> {
            eq(fewest(63, 1, 5, 10, 25), 6);
            eq(fewest(30, 25, 10, 5, 1), 2);
        });
        test("fewest coins: largest coin first is not always best", () -> {
            eq(fewest(6, 1, 3, 4), 2);
            eq(fewest(11, 1, 5, 6, 9), 2);
            eq(fewest(8, 6, 4), 2);
        });
        test("fewest coins: impossible amounts give -1", () -> {
            eq(fewest(3, 2), -1);
            eq(fewest(3, 5, 10), -1);
            eq(fewest(7), -1);
        });
        test("fewest coins: one denomination", () -> {
            eq(fewest(7, 7), 1);
            eq(fewest(700, 7), 100);
            eq(fewest(701, 7), -1);
        });
        test("fewest coins: amount 10,000 within 2 s", () -> {
            within(2000, "two calls with amount 10,000", () -> {
                eq(fewest(10_000, 83, 186, 408, 419), 25);
                eq(fewest(10_000, 1, 7, 23, 89, 233, 611), 20);
            });
        });
        test("ways to pay: amount 0 has exactly one way", () -> {
            eq(ways(0, 1, 2, 5), 1L);
            eq(ways(0), 1L);
        });
        test("ways to pay: small examples", () -> {
            eq(ways(5, 1, 2, 5), 4L);
            eq(ways(10, 2, 5, 3, 6), 5L);
        });
        test("ways to pay: the order of coins doesn't matter", () -> {
            eq(ways(3, 1, 2), 2L);
            eq(ways(4, 2, 1), 3L);
        });
        test("ways to pay: no way to pay", () -> {
            eq(ways(3, 2), 0L);
            eq(ways(3, 5, 10), 0L);
            eq(ways(5), 0L);
        });
        test("ways to pay: amount 10,000 with eight coins (above 2^31) within 2 s", () -> {
            long[] result = new long[1];
            within(2000, "waysToPay with amount 10,000", () -> result[0] = ways(10_000, 1, 2, 5, 10, 20, 50, 100, 200));
            eq(result[0], 1_133_873_304_647_601L);
        });
        test("best schedule: no slots", () -> eq(best(), 0L));
        test("best schedule: one slot", () -> eq(best(7), 7L));
        test("best schedule: two slots take the larger", () -> {
            eq(best(3, 9), 9L);
            eq(best(9, 3), 9L);
        });
        test("best schedule: every other slot", () -> eq(best(2, 7, 9, 3, 1), 12L));
        test("best schedule: skipping two slots in a row can win", () -> {
            eq(best(5, 1, 1, 5), 10L);
            eq(best(2, 1, 1, 9, 1, 1, 9), 20L);
        });
        test("best schedule: zero payouts", () -> {
            eq(best(0, 0, 0), 0L);
            eq(best(0, 5, 0), 5L);
        });
        test("best schedule: totals above 2^31", () -> {
            eq(best(2_000_000_000, 1, 2_000_000_000, 1, 2_000_000_000), 6_000_000_000L);
        });
        test("best schedule: 1,000,000 slots within 2 s", () -> {
            long[] payouts = new long[1_000_000];
            long state = 1;
            for (int i = 0; i < payouts.length; i++) {
                state = state * 48271 % 2147483647;
                payouts[i] = state % 10_000;
            }
            long[] result = new long[1];
            within(2000, "bestSchedule on 1,000,000 slots", () -> result[0] = Solution.bestSchedule(payouts));
            eq(result[0], 2_933_008_602L);
        });
        runTests();
    }
}
