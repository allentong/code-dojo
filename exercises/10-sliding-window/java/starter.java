final class Solution {
    /** Returns the length of the longest substring of s with no repeated character. */
    static int longestUniqueRun(String s) {
        throw new UnsupportedOperationException("TODO: implement longestUniqueRun");
    }

    /**
     * Returns the largest number of timestamps inside any window
     * [t, t + windowMs). timestamps are sorted ascending and may repeat;
     * windowMs is at least 1.
     */
    static int busiestWindow(long[] timestamps, long windowMs) {
        throw new UnsupportedOperationException("TODO: implement busiestWindow");
    }
}

/** Allows each user at most limit requests in any rolling window of windowMs milliseconds. */
final class RateLimiter {
    // TODO: add your fields

    RateLimiter(int limit, long windowMs) {
        throw new UnsupportedOperationException("TODO: implement RateLimiter");
    }

    /**
     * True when the user has fewer than limit allowed requests with a timestamp
     * greater than nowMs - windowMs. An allowed request counts; a denied one
     * doesn't. nowMs never decreases from one call to the next.
     */
    boolean allow(String userId, long nowMs) {
        throw new UnsupportedOperationException("TODO: implement allow");
    }
}
