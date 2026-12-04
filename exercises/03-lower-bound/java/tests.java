public class Main extends Dojo {
    static final int[] XS = {1, 3, 3, 3, 7, 9};

    public static void main(String[] args) {
        test("empty array", () -> eq(Solution.lowerBound(new int[0], 5), 0));
        test("single element", () -> {
            int[] xs = {5};
            eq("target 4", Solution.lowerBound(xs, 4), 0);
            eq("target 5", Solution.lowerBound(xs, 5), 0);
            eq("target 6", Solution.lowerBound(xs, 6), 1);
        });
        test("target below every element", () -> eq(Solution.lowerBound(XS, 0), 0));
        test("target above every element", () -> eq(Solution.lowerBound(XS, 10), XS.length));
        test("first of several duplicates", () -> eq(Solution.lowerBound(XS, 3), 1));
        test("target between elements", () -> {
            eq("target 4", Solution.lowerBound(XS, 4), 4);
            eq("target 8", Solution.lowerBound(XS, 8), 5);
        });
        test("all elements equal", () -> {
            int[] xs = {2, 2, 2, 2};
            eq("target 1", Solution.lowerBound(xs, 1), 0);
            eq("target 2", Solution.lowerBound(xs, 2), 0);
            eq("target 3", Solution.lowerBound(xs, 3), 4);
        });
        test("negative numbers", () -> {
            int[] xs = {-10, -5, 0, 5, 10};
            eq("target -7", Solution.lowerBound(xs, -7), 1);
            eq("target -10", Solution.lowerBound(xs, -10), 0);
            eq("target 11", Solution.lowerBound(xs, 11), 5);
        });
        test("every target against the even numbers 0..18", () -> {
            int[] xs = {0, 2, 4, 6, 8, 10, 12, 14, 16, 18};
            for (int t = -1; t <= 20; t++) {
                eq("target " + t, Solution.lowerBound(xs, t), Math.floorDiv(t + 1, 2));
            }
        });
        test("200,000 lookups in 1,000,000 elements within 2 s", () -> {
            int n = 1_000_000;
            int[] xs = new int[n];
            for (int i = 0; i < n; i++) {
                xs[i] = 2 * i;
            }
            within(2000, "200,000 lookups", () -> {
                for (long j = 0; j < 200_000; j++) {
                    int q = (int) (j * 7919 % 2_000_001);
                    int expected = (q + 1) / 2;
                    int got = Solution.lowerBound(xs, q);
                    if (got != expected) {
                        eq("target " + q, got, expected);
                    }
                }
            });
        });
        runTests();
    }
}
