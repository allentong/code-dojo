public class Main extends Dojo {
    static long[] split(long total, int... weights) {
        return Solution.split(total, weights);
    }

    static long[] longs(long... values) {
        return values;
    }

    public static void main(String[] args) {
        test("equal weights split evenly", () -> {
            eq(split(1000, 1, 1), longs(500, 500));
            eq(split(10000, 1, 1, 1, 1), longs(2500, 2500, 2500, 2500));
        });
        test("a single weight takes the whole total", () -> eq(split(999, 5), longs(999)));
        test("zero weights get nothing", () -> {
            eq(split(1000, 0, 3, 1), longs(0, 750, 250));
            eq(split(10, 0, 1, 1, 0), longs(0, 5, 5, 0));
        });
        test("a zero total gives zero shares", () -> eq(split(0, 1, 2, 3), longs(0, 0, 0)));
        test("no positive weight is an error", () -> {
            expectThrows(IllegalArgumentException.class, () -> split(100, 0, 0));
            expectThrows(IllegalArgumentException.class, () -> split(100));
        });
        test("shares always add up to the total", () -> {
            long[] totals = {7, -7, 100, -999, 123457};
            int[][] weightSets = {{1, 1, 1}, {1, 1, 1}, {1, 2}, {3, 5, 7}, {2, 3, 5, 7, 11}};
            for (int c = 0; c < totals.length; c++) {
                long sum = 0;
                for (long share : split(totals[c], weightSets[c])) {
                    sum += share;
                }
                eq("sum of split(" + totals[c] + ", " + java.util.Arrays.toString(weightSets[c]) + ")", sum, totals[c]);
            }
        });
        test("fewer cents than people", () -> {
            eq(split(3, 1, 1, 1, 1, 1), longs(1, 1, 1, 0, 0));
            eq(split(100, 1, 1, 1), longs(34, 33, 33));
        });
        test("the leftover cent goes to the largest remainder", () -> eq(split(100, 1, 2), longs(33, 67)));
        test("leftover cents go to the largest remainders first", () -> eq(split(10, 1, 2, 4), longs(1, 3, 6)));
        test("equal remainders go to the lower index", () -> {
            eq(split(10, 2, 1, 1), longs(5, 3, 2));
            eq(split(13, 2, 1, 1, 1), longs(5, 3, 3, 2));
        });
        test("percentages of a dollar split exactly", () -> {
            eq(split(100, 71, 29), longs(71, 29));
            eq(split(100, 17, 29, 54), longs(17, 29, 54));
        });
        test("large totals split exactly", () ->
            eq(split(10_000_000_000L, 31, 69), longs(3_100_000_000L, 6_900_000_000L)));
        test("a negative total splits like a refund", () -> {
            eq(split(-100, 1, 1, 1), longs(-34, -33, -33));
            eq(split(-100, 1, 2), longs(-33, -67));
        });
        test("a negative total mirrors the positive split", () -> {
            eq(split(-13, 2, 1, 1, 1), longs(-5, -3, -3, -2));
            eq(split(-101, 1, 1), longs(-51, -50));
            eq(split(-10, 1, 2, 4), longs(-1, -3, -6));
        });
        test("formatCents groups thousands with commas", () -> {
            eq(Solution.formatCents(1_234_567), "$12,345.67");
            eq(Solution.formatCents(99_999), "$999.99");
            eq(Solution.formatCents(100_000_099), "$1,000,000.99");
            eq(Solution.formatCents(123_456_789_012L), "$1,234,567,890.12");
        });
        test("formatCents always shows two cent digits", () -> {
            eq(Solution.formatCents(5), "$0.05");
            eq(Solution.formatCents(0), "$0.00");
            eq(Solution.formatCents(1205), "$12.05");
            eq(Solution.formatCents(100_000), "$1,000.00");
        });
        test("formatCents puts the minus sign before the dollar sign", () -> {
            eq(Solution.formatCents(-5), "-$0.05");
            eq(Solution.formatCents(-100_000), "-$1,000.00");
            eq(Solution.formatCents(-1_234_567), "-$12,345.67");
        });
        test("200,000 weights within 1 second", () -> {
            int[] weights = new int[200_000];
            for (int i = 0; i < weights.length; i++) {
                weights[i] = (int) ((long) i * 7919 % 1000);
            }
            long[][] got = new long[1][];
            within(1000, "split among 200,000 weights", () -> got[0] = split(1_234_567_891, weights));
            long[] shares = got[0];
            long sum = 0;
            long checksum = 0;
            for (int i = 0; i < shares.length; i++) {
                sum += shares[i];
                checksum = (checksum + shares[i] * (i + 1)) % 1_000_000_007;
            }
            eq("sum of shares", sum, 1_234_567_891L);
            eq("shares[1], shares[199999] and checksum", longs(shares[1], shares[199_999], checksum), longs(11_357, 1001, 321_315_332));
        });
        runTests();
    }
}
