/** Net amounts over ranges of a ledger of daily amounts in cents. */
final class Flows {
    // TODO: add your fields

    /** Builds the ledger once, in O(n). */
    Flows(long[] amounts) {
        throw new UnsupportedOperationException("TODO: implement Flows");
    }

    /**
     * The sum of amounts[from..to): day from included, day to excluded.
     * 0 <= from <= to <= amounts.length. O(1) per call.
     */
    long net(int from, int to) {
        throw new UnsupportedOperationException("TODO: implement net");
    }
}

final class Solution {
    /** How many non-empty runs of consecutive days sum to exactly k. */
    static long countPeriodsWithNet(long[] amounts, long k) {
        throw new UnsupportedOperationException("TODO: implement countPeriodsWithNet");
    }

    /** The length of the longest run of consecutive days that sums to 0, or 0. */
    static int longestBreakEven(long[] amounts) {
        throw new UnsupportedOperationException("TODO: implement longestBreakEven");
    }
}
