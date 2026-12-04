import java.util.ArrayList;
import java.util.List;

public class Main extends Dojo {
    static long next(long state) {
        return state * 48271 % 2147483647;
    }

    /** n seeded pseudo-random integers in [lo, hi], the same in every language. */
    static long[] randomInts(int n, long seed, long lo, long hi) {
        long[] out = new long[n];
        long state = seed;
        for (int i = 0; i < n; i++) {
            state = next(state);
            out[i] = lo + state % (hi - lo + 1);
        }
        return out;
    }

    /**
     * Amounts that move the balance between the levels 0, 100, ..., 600, so many
     * periods net to 0 and the counts pass 2^31.
     */
    static long[] boundedWalk(int n, long seed) {
        long[] out = new long[n];
        long state = seed;
        long level = 0;
        for (int i = 0; i < n; i++) {
            state = next(state);
            long nextLevel = state % 7 * 100;
            out[i] = nextLevel - level;
            level = nextLevel;
        }
        return out;
    }

    static long bruteCount(long[] amounts, long k) {
        long count = 0;
        for (int i = 0; i < amounts.length; i++) {
            long sum = 0;
            for (int j = i; j < amounts.length; j++) {
                sum += amounts[j];
                if (sum == k) {
                    count++;
                }
            }
        }
        return count;
    }

    static int bruteLongest(long[] amounts) {
        int best = 0;
        for (int i = 0; i < amounts.length; i++) {
            long sum = 0;
            for (int j = i; j < amounts.length; j++) {
                sum += amounts[j];
                if (sum == 0) {
                    best = Math.max(best, j - i + 1);
                }
            }
        }
        return best;
    }

    static List<long[]> randomLedgers() {
        List<long[]> ledgers = new ArrayList<>();
        for (long seed : new long[] {3, 4, 5}) {
            long[] amounts = randomInts(300, seed, -3, 3);
            for (int i = 0; i < amounts.length; i++) {
                amounts[i] *= 100;
            }
            ledgers.add(amounts);
        }
        return ledgers;
    }

    static long[] longs(long... values) {
        return values;
    }

    public static void main(String[] args) {
        test("net: example from the prompt", () -> {
            var flows = new Flows(longs(500, -200, 300, -1000, 250));
            eq("net(0, 5)", flows.net(0, 5), -150L);
            eq("net(1, 3)", flows.net(1, 3), 100L);
            eq("net(0, 1)", flows.net(0, 1), 500L);
            eq("net(4, 5)", flows.net(4, 5), 250L);
        });
        test("net: empty ranges are 0", () -> {
            var flows = new Flows(longs(500, -200, 300));
            for (int i = 0; i <= 3; i++) {
                eq("net(" + i + ", " + i + ")", flows.net(i, i), 0L);
            }
        });
        test("net: empty ledger", () -> eq(new Flows(longs()).net(0, 0), 0L));
        test("net: single day", () -> {
            var flows = new Flows(longs(-750));
            eq("net(0, 1)", flows.net(0, 1), -750L);
            eq("net(1, 1)", flows.net(1, 1), 0L);
        });
        test("net: totals past 2^31", () -> {
            var flows = new Flows(longs(2_000_000_000, 2_000_000_000, 2_000_000_000, -1));
            eq("net(0, 3)", flows.net(0, 3), 6_000_000_000L);
            eq("net(1, 4)", flows.net(1, 4), 3_999_999_999L);
        });
        test("net: 1,000,000 queries on 100,000 days within 2 s", () -> {
            int n = 100_000;
            long[] amounts = randomInts(n, 5, -10_000, 10_000);
            long[] total = {0};
            within(2000, "building and 1,000,000 queries", () -> {
                var flows = new Flows(amounts);
                long state = 99;
                for (int q = 0; q < 1_000_000; q++) {
                    state = next(state);
                    int a = (int) (state % (n + 1));
                    state = next(state);
                    int b = (int) (state % (n + 1));
                    total[0] += flows.net(Math.min(a, b), Math.max(a, b));
                }
            });
            eq("sum of all answers", total[0], -419_009_883_658L);
        });

        test("periods with net: example from the prompt", () ->
                eq(Solution.countPeriodsWithNet(longs(100, -100, 100, -100), 0), 4L));
        test("periods with net: no days", () -> eq(Solution.countPeriodsWithNet(longs(), 0), 0L));
        test("periods with net: one day", () -> {
            eq("k = 500", Solution.countPeriodsWithNet(longs(500), 500), 1L);
            eq("k = 0", Solution.countPeriodsWithNet(longs(500), 0), 0L);
        });
        test("periods with net: periods that start on day 0", () ->
                eq(Solution.countPeriodsWithNet(longs(300, 200, -500, 500), 500), 3L));
        test("periods with net: negative amounts", () ->
                eq(Solution.countPeriodsWithNet(longs(100, -100, 100), 100), 3L));
        test("periods with net: negative target", () ->
                eq(Solution.countPeriodsWithNet(longs(-100, -200, 300, -300), -300), 3L));
        test("periods with net: every run of zero days counts", () ->
                eq(Solution.countPeriodsWithNet(longs(0, 0, 0, 0), 0), 10L));
        test("periods with net: matches brute force on random ledgers", () -> {
            List<long[]> ledgers = randomLedgers();
            for (int i = 0; i < ledgers.size(); i++) {
                for (long k : longs(0, 100, -200, 700)) {
                    long[] amounts = ledgers.get(i);
                    eq("ledger " + i + ", k = " + k, Solution.countPeriodsWithNet(amounts, k), bruteCount(amounts, k));
                }
            }
        });
        test("periods with net: 200,000 days within 2 s", () -> {
            long[] walk = boundedWalk(200_000, 7);
            long[] drift = randomInts(200_000, 13, -500, 1000);
            long[] counts = new long[3];
            within(2000, "three counts over 200,000 days", () -> {
                counts[0] = Solution.countPeriodsWithNet(walk, 0);
                counts[1] = Solution.countPeriodsWithNet(walk, 300);
                counts[2] = Solution.countPeriodsWithNet(drift, 1500);
            });
            eq("bounded walk, k = 0", counts[0], 2_857_086_211L);
            eq("bounded walk, k = 300", counts[1], 1_634_301_110L);
            eq("random amounts, k = 1500", counts[2], 829L);
        });

        test("break-even: example from the prompt", () ->
                eq(Solution.longestBreakEven(longs(300, -100, -200, 500, -500, 100)), 5));
        test("break-even: no days", () -> eq(Solution.longestBreakEven(longs()), 0));
        test("break-even: no run sums to 0", () -> eq(Solution.longestBreakEven(longs(100, 200)), 0));
        test("break-even: one zero day", () -> {
            eq("[0]", Solution.longestBreakEven(longs(0)), 1);
            eq("[100, 0, 100]", Solution.longestBreakEven(longs(100, 0, 100)), 1);
        });
        test("break-even: the whole ledger", () -> eq(Solution.longestBreakEven(longs(100, -100)), 2));
        test("break-even: a run in the middle", () ->
                eq(Solution.longestBreakEven(longs(500, 100, -100, 200, -200)), 4));
        test("break-even: keeps the earliest start", () ->
                eq(Solution.longestBreakEven(longs(100, -100, 100, -100)), 4));
        test("break-even: matches brute force on random ledgers", () -> {
            List<long[]> ledgers = randomLedgers();
            for (int i = 0; i < ledgers.size(); i++) {
                eq("ledger " + i, Solution.longestBreakEven(ledgers.get(i)), bruteLongest(ledgers.get(i)));
            }
        });
        test("break-even: 200,000 days within 2 s", () -> {
            long[] drift = randomInts(200_000, 17, -1000, 1200);
            long[] walk = boundedWalk(200_000, 7);
            int[] lengths = new int[2];
            within(2000, "two ledgers of 200,000 days", () -> {
                lengths[0] = Solution.longestBreakEven(drift);
                lengths[1] = Solution.longestBreakEven(walk);
            });
            eq("random amounts", lengths[0], 531);
            eq("bounded walk", lengths[1], 199_997);
        });
        runTests();
    }
}
