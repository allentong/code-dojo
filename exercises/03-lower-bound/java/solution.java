final class Solution {
    static int lowerBound(int[] xs, int target) {
        // Invariant: everything before lo is < target, everything from hi on is >= target.
        int lo = 0;
        int hi = xs.length;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1; // unsigned shift: no overflow even when lo + hi wraps
            if (xs[mid] < target) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        return lo;
    }
}
