import java.util.ArrayList;
import java.util.List;

public class Main extends Dojo {
    static int[] ids(int... values) {
        return values;
    }

    static Reconciliation result(List<Integer> onlyInA, List<Integer> onlyInB) {
        return new Reconciliation(onlyInA, onlyInB);
    }

    public static void main(String[] args) {
        test("reconcile: both lists empty", () -> eq(Solution.reconcile(ids(), ids()), result(List.of(), List.of())));
        test("reconcile: one list empty", () -> {
            eq(Solution.reconcile(ids(1, 2, 3), ids()), result(List.of(1, 2, 3), List.of()));
            eq(Solution.reconcile(ids(), ids(4, 5)), result(List.of(), List.of(4, 5)));
        });
        test("reconcile: identical lists", () ->
                eq(Solution.reconcile(ids(2, 4, 6), ids(2, 4, 6)), result(List.of(), List.of())));
        test("reconcile: interleaved ids", () ->
                eq(Solution.reconcile(ids(1, 3, 5, 7), ids(2, 3, 6, 7, 9)), result(List.of(1, 5), List.of(2, 6, 9))));
        test("reconcile: leftovers after one list runs out", () -> {
            eq(Solution.reconcile(ids(10, 20, 30, 40, 50), ids(20)), result(List.of(10, 30, 40, 50), List.of()));
            eq(Solution.reconcile(ids(5), ids(1, 2, 3, 5, 8, 13)), result(List.of(), List.of(1, 2, 3, 8, 13)));
        });
        test("reconcile: disjoint ranges", () -> {
            eq(Solution.reconcile(ids(1, 2, 3), ids(7, 8, 9)), result(List.of(1, 2, 3), List.of(7, 8, 9)));
            eq(Solution.reconcile(ids(7, 8, 9), ids(1, 2, 3)), result(List.of(7, 8, 9), List.of(1, 2, 3)));
        });
        test("reconcile: single ids", () -> {
            eq(Solution.reconcile(ids(4), ids(4)), result(List.of(), List.of()));
            eq(Solution.reconcile(ids(4), ids(5)), result(List.of(4), List.of(5)));
        });

        test("pairs: fewer than two amounts", () -> {
            eq(Solution.countPairsAtMost(new long[] {}, 100), 0L);
            eq(Solution.countPairsAtMost(new long[] {5}, 100), 0L);
        });
        test("pairs: small example", () -> eq(Solution.countPairsAtMost(new long[] {1, 2, 3, 4, 5}, 6), 6L));
        test("pairs: every pair fits", () -> eq(Solution.countPairsAtMost(new long[] {1, 2, 3, 4}, 100), 6L));
        test("pairs: no pair fits", () -> eq(Solution.countPairsAtMost(new long[] {10, 20, 30}, 15), 0L));
        test("pairs: repeated amounts count by index", () -> {
            eq("limit 4", Solution.countPairsAtMost(new long[] {2, 2, 2, 2}, 4), 6L);
            eq("limit 3", Solution.countPairsAtMost(new long[] {2, 2, 2, 2}, 3), 0L);
        });
        test("pairs: negative amounts", () -> {
            long[] amounts = {-5, -2, 0, 3, 7};
            eq("limit 1", Solution.countPairsAtMost(amounts, 1), 5L);
            eq("limit -7", Solution.countPairsAtMost(amounts, -7), 1L);
            eq("limit -8", Solution.countPairsAtMost(amounts, -8), 0L);
        });
        test("pairs: an amount is never paired with itself", () -> {
            eq("[1, 5] limit 2", Solution.countPairsAtMost(new long[] {1, 5}, 2), 0L);
            eq("[3, 3] limit 6", Solution.countPairsAtMost(new long[] {3, 3}, 6), 1L);
        });
        test("pairs: a sum equal to the limit counts", () -> {
            eq("limit 0", Solution.countPairsAtMost(new long[] {-3, 3}, 0), 1L);
            eq("limit -1", Solution.countPairsAtMost(new long[] {-3, 3}, -1), 0L);
        });

        test("reconcile: large lists in one pass", () -> {
            int n = 1_000_000;
            int[] a = new int[n];
            int[] b = new int[n];
            List<Integer> onlyInA = new ArrayList<>();
            List<Integer> onlyInB = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                a[i] = 2 * i;
                b[i] = 3 * i;
                if (a[i] % 3 != 0) {
                    onlyInA.add(a[i]);
                }
                if (b[i] % 2 != 0 || b[i] >= 2 * n) {
                    onlyInB.add(b[i]);
                }
            }
            Reconciliation[] got = new Reconciliation[1];
            within(1000, "reconcile on 1,000,000 ids each", () -> got[0] = Solution.reconcile(a, b));
            eq("onlyInA size", got[0].onlyInA().size(), onlyInA.size());
            eq("onlyInB size", got[0].onlyInB().size(), onlyInB.size());
            eq(got[0], result(onlyInA, onlyInB));
        });
        test("pairs: large input, more than 2^31 pairs", () -> {
            // -50,000 to 49,999, each twice.
            long[] amounts = new long[200_000];
            for (int i = 0; i < amounts.length; i++) {
                amounts[i] = i / 2 - 50_000;
            }
            long[] count = new long[1];
            within(1000, "countPairsAtMost on 200,000 amounts", () -> count[0] = Solution.countPairsAtMost(amounts, 10));
            eq(count[0], 10_002_249_862L);
        });
        runTests();
    }
}
