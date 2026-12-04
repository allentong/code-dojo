import java.util.List;

/** The result of reconcile. The tests use this record; keep it. */
record Reconciliation(List<Integer> onlyInA, List<Integer> onlyInB) {}

final class Solution {
    /**
     * a and b are sorted ascending without duplicates. Returns the ids only in
     * a and the ids only in b, both ascending.
     */
    static Reconciliation reconcile(int[] a, int[] b) {
        throw new UnsupportedOperationException("TODO: implement reconcile");
    }

    /**
     * amounts is sorted ascending and may repeat or be negative. Counts the
     * index pairs i < j with amounts[i] + amounts[j] <= limit.
     */
    static long countPairsAtMost(long[] amounts, long limit) {
        throw new UnsupportedOperationException("TODO: implement countPairsAtMost");
    }
}
