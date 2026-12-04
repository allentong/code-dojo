import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Map;

final class Solution {
    static int longestUniqueRun(String s) {
        int[] codePoints = s.codePoints().toArray();
        Map<Integer, Integer> lastSeen = new HashMap<>();
        int start = 0; // first index of the current run
        int best = 0;
        for (int i = 0; i < codePoints.length; i++) {
            Integer prev = lastSeen.put(codePoints[i], i);
            // Only a repeat inside the current run moves the start. Older ones
            // are already behind it, and the start never moves backwards.
            if (prev != null && prev >= start) {
                start = prev + 1;
            }
            best = Math.max(best, i - start + 1);
        }
        return best;
    }

    static int busiestWindow(long[] timestamps, long windowMs) {
        int best = 0;
        int left = 0;
        for (int right = 0; right < timestamps.length; right++) {
            // Drop everything too old to share a window with timestamps[right].
            while (timestamps[right] - timestamps[left] >= windowMs) {
                left++;
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}

final class RateLimiter {
    private final int limit;
    private final long windowMs;
    // Each user's allowed timestamps inside the window, oldest first.
    private final Map<String, ArrayDeque<Long>> users = new HashMap<>();

    RateLimiter(int limit, long windowMs) {
        this.limit = limit;
        this.windowMs = windowMs;
    }

    boolean allow(String userId, long nowMs) {
        ArrayDeque<Long> times = users.computeIfAbsent(userId, id -> new ArrayDeque<>());
        long expired = nowMs - windowMs;
        while (!times.isEmpty() && times.peekFirst() <= expired) {
            times.pollFirst();
        }
        if (times.size() >= limit) {
            return false;
        }
        times.addLast(nowMs);
        return true;
    }
}
