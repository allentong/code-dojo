import java.util.HashMap;
import java.util.Map;

final class Flows {
    /** prefix[i] is the sum of the first i days, so prefix[0] == 0. */
    private final long[] prefix;

    Flows(long[] amounts) {
        prefix = new long[amounts.length + 1];
        for (int i = 0; i < amounts.length; i++) {
            prefix[i + 1] = prefix[i] + amounts[i];
        }
    }

    long net(int from, int to) {
        return prefix[to] - prefix[from];
    }
}

final class Solution {
    static long countPeriodsWithNet(long[] amounts, long k) {
        // How often each prefix sum has appeared so far. The empty prefix
        // counts once, so periods that start on day 0 are found too.
        Map<Long, Long> seen = new HashMap<>();
        seen.put(0L, 1L);
        long prefix = 0;
        long count = 0;
        for (long amount : amounts) {
            prefix += amount;
            // A period ending today sums to k when an earlier prefix is prefix - k.
            count += seen.getOrDefault(prefix - k, 0L);
            seen.merge(prefix, 1L, Long::sum);
        }
        return count;
    }

    static int longestBreakEven(long[] amounts) {
        // The first index where each prefix sum appeared. Two equal prefixes
        // mark a run that sums to 0, and the earliest one gives the longest run.
        Map<Long, Integer> firstSeen = new HashMap<>();
        firstSeen.put(0L, 0);
        long prefix = 0;
        int best = 0;
        for (int i = 0; i < amounts.length; i++) {
            prefix += amounts[i];
            // putIfAbsent returns the earlier index, or null after storing this one.
            Integer start = firstSeen.putIfAbsent(prefix, i + 1);
            if (start != null) {
                best = Math.max(best, i + 1 - start);
            }
        }
        return best;
    }
}
