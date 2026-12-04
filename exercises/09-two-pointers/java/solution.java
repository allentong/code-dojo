import java.util.ArrayList;
import java.util.List;

record Reconciliation(List<Integer> onlyInA, List<Integer> onlyInB) {}

final class Solution {
    static Reconciliation reconcile(int[] a, int[] b) {
        List<Integer> onlyInA = new ArrayList<>();
        List<Integer> onlyInB = new ArrayList<>();
        int i = 0;
        int j = 0;
        while (i < a.length && j < b.length) {
            if (a[i] == b[j]) {
                i++;
                j++;
            } else if (a[i] < b[j]) {
                // b has passed a[i] without seeing it, so b doesn't have it.
                onlyInA.add(a[i++]);
            } else {
                onlyInB.add(b[j++]);
            }
        }
        // At most one list has anything left, and none of it has a match.
        while (i < a.length) {
            onlyInA.add(a[i++]);
        }
        while (j < b.length) {
            onlyInB.add(b[j++]);
        }
        return new Reconciliation(onlyInA, onlyInB);
    }

    static long countPairsAtMost(long[] amounts, long limit) {
        long count = 0;
        int lo = 0;
        int hi = amounts.length - 1;
        while (lo < hi) {
            if (amounts[lo] + amounts[hi] <= limit) {
                // amounts[lo] also fits with every index between lo and hi.
                count += hi - lo;
                lo++;
            } else {
                // amounts[hi] is too big even for the smallest amount left.
                hi--;
            }
        }
        return count;
    }
}
