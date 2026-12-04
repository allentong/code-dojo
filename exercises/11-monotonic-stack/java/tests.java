public class Main extends Dojo {
    /** n seeded pseudo-random integers in [lo, hi], the same in every language. */
    static int[] randomInts(int n, long seed, int lo, int hi) {
        int[] out = new int[n];
        long state = seed;
        for (int i = 0; i < n; i++) {
            state = state * 48271 % 2147483647;
            out[i] = lo + (int) (state % (hi - lo + 1));
        }
        return out;
    }

    /** n values (n even) falling from n/2 to 1, then rising from 1 to n/2. */
    static int[] valley(int n) {
        int half = n / 2;
        int[] out = new int[n];
        for (int i = 0; i < n; i++) {
            out[i] = i < half ? half - i : i - half + 1;
        }
        return out;
    }

    /** Reports the first differing index instead of printing a million values. */
    static void sameArray(String what, int[] actual, int[] expected) {
        eq(what + " length", actual.length, expected.length);
        for (int i = 0; i < expected.length; i++) {
            if (actual[i] != expected[i]) {
                eq(what + "[" + i + "]", actual[i], expected[i]);
            }
        }
    }

    static int[] bruteDays(int[] prices) {
        int[] out = new int[prices.length];
        for (int i = 0; i < prices.length; i++) {
            for (int j = i + 1; j < prices.length; j++) {
                if (prices[j] > prices[i]) {
                    out[i] = j - i;
                    break;
                }
            }
        }
        return out;
    }

    static int[] bruteRollingMax(int[] values, int k) {
        int[] out = new int[values.length - k + 1];
        for (int i = 0; i < out.length; i++) {
            int best = values[i];
            for (int j = i; j < i + k; j++) {
                best = Math.max(best, values[j]);
            }
            out[i] = best;
        }
        return out;
    }

    static long bruteRectangle(int[] heights) {
        long best = 0;
        for (int i = 0; i < heights.length; i++) {
            int low = heights[i];
            for (int j = i; j < heights.length; j++) {
                low = Math.min(low, heights[j]);
                best = Math.max(best, (long) low * (j - i + 1));
            }
        }
        return best;
    }

    static int[] ints(int... values) {
        return values;
    }

    public static void main(String[] args) {
        test("days until higher: example from the prompt", () ->
                eq(Solution.daysUntilHigher(ints(73, 74, 75, 71, 69, 72, 76, 73)), ints(1, 1, 4, 2, 1, 1, 0, 0)));
        test("days until higher: no days", () -> eq(Solution.daysUntilHigher(ints()), ints()));
        test("days until higher: one day", () -> eq(Solution.daysUntilHigher(ints(5)), ints(0)));
        test("days until higher: an equal price is not higher", () -> {
            eq("[3, 3, 3]", Solution.daysUntilHigher(ints(3, 3, 3)), ints(0, 0, 0));
            eq("[3, 3, 4]", Solution.daysUntilHigher(ints(3, 3, 4)), ints(2, 1, 0));
        });
        test("days until higher: falling prices all wait for the last day", () ->
                eq(Solution.daysUntilHigher(ints(5, 4, 3, 2, 1, 6)), ints(5, 4, 3, 2, 1, 0)));
        test("days until higher: rising prices wait one day each", () ->
                eq(Solution.daysUntilHigher(ints(1, 2, 3, 4)), ints(1, 1, 1, 0)));
        test("days until higher: matches brute force on 2,000 random prices", () -> {
            int[] prices = randomInts(2000, 11, 1, 50);
            sameArray("days", Solution.daysUntilHigher(prices), bruteDays(prices));
        });
        test("days until higher: 1,000,000 days within 2 s", () -> {
            int n = 1_000_000;
            int half = n / 2;
            int[] prices = valley(n);
            int[] expected = new int[n];
            for (int i = 1; i < n - 1; i++) {
                expected[i] = i < half ? n - 2 * i : 1;
            }
            int[][] got = new int[1][];
            within(2000, "1,000,000 days", () -> got[0] = Solution.daysUntilHigher(prices));
            sameArray("days", got[0], expected);
        });

        test("rolling max: example from the prompt", () ->
                eq(Solution.rollingMax(ints(1, 3, -1, -3, 5, 3, 6, 7), 3), ints(3, 3, 5, 5, 6, 7)));
        test("rolling max: a window of 1 returns the values", () ->
                eq(Solution.rollingMax(ints(4, -2, 7), 1), ints(4, -2, 7)));
        test("rolling max: one window covers every value", () ->
                eq(Solution.rollingMax(ints(4, -2, 7, 1), 4), ints(7)));
        test("rolling max: one value", () -> eq(Solution.rollingMax(ints(7), 1), ints(7)));
        test("rolling max: repeated values", () -> {
            eq("[5, 5, 1, 1], k = 2", Solution.rollingMax(ints(5, 5, 1, 1), 2), ints(5, 5, 1));
            eq("[4, 4, 4, 2, 4], k = 3", Solution.rollingMax(ints(4, 4, 4, 2, 4), 3), ints(4, 4, 4));
        });
        test("rolling max: negative values", () ->
                eq(Solution.rollingMax(ints(-5, -2, -8, -1), 2), ints(-2, -2, -1)));
        test("rolling max: matches brute force on 2,000 random values", () -> {
            int[] values = randomInts(2000, 23, -1000, 1000);
            for (int k : ints(1, 2, 3, 10, 100, 1999, 2000)) {
                sameArray("k = " + k, Solution.rollingMax(values, k), bruteRollingMax(values, k));
            }
        });
        test("rolling max: 1,000,000 values, window 100,000, within 2 s", () -> {
            int n = 1_000_000;
            int k = 100_000;
            int[] values = valley(n);
            // In a valley the max of a window is at one of its two ends.
            int[] expected = new int[n - k + 1];
            for (int i = 0; i < expected.length; i++) {
                expected[i] = Math.max(values[i], values[i + k - 1]);
            }
            int[][] got = new int[1][];
            within(2000, "1,000,000 values", () -> got[0] = Solution.rollingMax(values, k));
            sameArray("maxes", got[0], expected);
        });

        test("largest rectangle: example from the prompt", () ->
                eq(Solution.largestRectangle(ints(2, 1, 5, 6, 2, 3)), 10L));
        test("largest rectangle: no bars", () -> eq(Solution.largestRectangle(ints()), 0L));
        test("largest rectangle: one bar", () -> eq(Solution.largestRectangle(ints(7)), 7L));
        test("largest rectangle: zero heights", () -> eq(Solution.largestRectangle(ints(0, 0, 0)), 0L));
        test("largest rectangle: equal heights", () -> eq(Solution.largestRectangle(ints(3, 3, 3, 3)), 12L));
        test("largest rectangle: rising and falling bars", () -> {
            eq("rising", Solution.largestRectangle(ints(1, 2, 3, 4, 5)), 9L);
            eq("falling", Solution.largestRectangle(ints(5, 4, 3, 2, 1)), 9L);
            eq("[2, 4]", Solution.largestRectangle(ints(2, 4)), 4L);
        });
        test("largest rectangle: a zero bar splits the chart", () ->
                eq(Solution.largestRectangle(ints(4, 4, 0, 3, 3, 3)), 9L));
        test("largest rectangle: area past 2^31", () ->
                eq(Solution.largestRectangle(ints(2_000_000_000, 2_000_000_000)), 4_000_000_000L));
        test("largest rectangle: matches brute force on 500 random bars", () -> {
            int[] heights = randomInts(500, 37, 0, 30);
            eq(Solution.largestRectangle(heights), bruteRectangle(heights));
        });
        test("largest rectangle: 1,000,000 bars within 2 s", () -> {
            int[] heights = valley(1_000_000);
            long[] got = new long[1];
            within(2000, "1,000,000 bars", () -> got[0] = Solution.largestRectangle(heights));
            eq(got[0], 62_500_250_000L);
        });
        runTests();
    }
}
