import java.util.ArrayList;
import java.util.List;

public class Main extends Dojo {
    static final long EPOCH = 1_700_000_000_000L;

    /** Sends one user's requests in order and returns each decision. */
    static List<Boolean> decide(RateLimiter limiter, String user, long... times) {
        List<Boolean> out = new ArrayList<>();
        for (long now : times) {
            out.add(limiter.allow(user, now));
        }
        return out;
    }

    public static void main(String[] args) {
        test("unique run: empty string", () -> eq(Solution.longestUniqueRun(""), 0));
        test("unique run: one character", () -> eq(Solution.longestUniqueRun("a"), 1));
        test("unique run: all the same character", () -> eq(Solution.longestUniqueRun("bbbbb"), 1));
        test("unique run: classic examples", () -> {
            eq("abcabcbb", Solution.longestUniqueRun("abcabcbb"), 3);
            eq("pwwkew", Solution.longestUniqueRun("pwwkew"), 3);
        });
        test("unique run: the whole string", () -> eq(Solution.longestUniqueRun("abcdef"), 6));
        test("unique run: a repeat from before the window doesn't shrink it", () -> {
            eq("abba", Solution.longestUniqueRun("abba"), 2);
            eq("tmmzuxt", Solution.longestUniqueRun("tmmzuxt"), 5);
        });
        test("unique run: spaces and punctuation are characters", () -> {
            eq("ab, cd!", Solution.longestUniqueRun("ab, cd!"), 7);
            eq("hi there", Solution.longestUniqueRun("hi there"), 6);
        });
        test("unique run: case matters", () -> {
            eq("aA", Solution.longestUniqueRun("aA"), 2);
            eq("abcABCabc", Solution.longestUniqueRun("abcABCabc"), 6);
        });

        test("busiest window: no timestamps", () -> eq(Solution.busiestWindow(new long[] {}, 1000), 0));
        test("busiest window: one timestamp", () -> eq(Solution.busiestWindow(new long[] {5}, 10), 1));
        test("busiest window: everything in one window", () ->
                eq(Solution.busiestWindow(new long[] {0, 100, 200, 300}, 1000), 4));
        test("busiest window: the end of the window is excluded", () -> {
            eq("[0, 1000]", Solution.busiestWindow(new long[] {0, 1000}, 1000), 1);
            eq("[0, 999]", Solution.busiestWindow(new long[] {0, 999}, 1000), 2);
        });
        test("busiest window: repeated timestamps", () -> {
            eq("[7, 7, 7, 7]", Solution.busiestWindow(new long[] {7, 7, 7, 7}, 1), 4);
            eq("[1, 1, 2, 2, 2, 3]", Solution.busiestWindow(new long[] {1, 1, 2, 2, 2, 3}, 1), 3);
        });
        test("busiest window: the busiest stretch is in the middle", () -> {
            long[] ts = {0, 10, 500, 510, 520, 530, 2000};
            eq("windowMs 100", Solution.busiestWindow(ts, 100), 4);
            eq("windowMs 30", Solution.busiestWindow(ts, 30), 3);
        });
        test("busiest window: epoch milliseconds", () ->
                eq(Solution.busiestWindow(new long[] {EPOCH, EPOCH + 500, EPOCH + 1000, EPOCH + 1200}, 1000), 3));
        test("busiest window: a burst after a quiet stretch", () ->
                eq(Solution.busiestWindow(new long[] {0, 5000, 5001, 5002, 9000}, 10), 3));

        test("limiter: allows up to the limit", () ->
                eq(decide(new RateLimiter(3, 1000), "ada", 0, 1, 2, 3), List.of(true, true, true, false)));
        test("limiter: the oldest request leaves the window", () ->
                eq(decide(new RateLimiter(2, 1000), "ada", 0, 500, 999, 1000, 1001, 1500),
                        List.of(true, true, false, true, false, true)));
        test("limiter: denied requests don't count", () ->
                eq(decide(new RateLimiter(1, 100), "ada", 0, 50, 99, 100, 150, 199, 200),
                        List.of(true, false, false, true, false, false, true)));
        test("limiter: users are independent", () -> {
            var limiter = new RateLimiter(1, 1000);
            eq("ada at 0", limiter.allow("ada", 0), true);
            eq("grace at 0", limiter.allow("grace", 0), true);
            eq("ada at 1", limiter.allow("ada", 1), false);
            eq("linus at 1", limiter.allow("linus", 1), true);
            eq("grace at 2", limiter.allow("grace", 2), false);
        });
        test("limiter: several calls at the same time", () ->
                eq(decide(new RateLimiter(2, 10), "ada", 5, 5, 5, 14, 15, 15, 15),
                        List.of(true, true, false, false, true, true, false)));
        test("limiter: a 1 ms window", () ->
                eq(decide(new RateLimiter(1, 1), "ada", 0, 0, 1, 1, 2), List.of(true, false, true, false, true)));
        test("limiter: a long idle gap clears everything", () ->
                eq(decide(new RateLimiter(3, 1000), "ada", 0, 1, 2, 3, 1_000_000, 1_000_000, 1_000_000, 1_000_000),
                        List.of(true, true, true, false, true, true, true, false)));
        test("limiter: epoch milliseconds", () ->
                eq(decide(new RateLimiter(2, 60_000), "ada",
                                EPOCH, EPOCH + 1, EPOCH + 2, EPOCH + 60_000, EPOCH + 60_001, EPOCH + 60_002),
                        List.of(true, true, false, true, true, false)));
        test("limiter: separate limiters keep separate state", () -> {
            var first = new RateLimiter(1, 1000);
            var second = new RateLimiter(1, 1000);
            eq("first limiter at 0", first.allow("ada", 0), true);
            eq("second limiter at 0", second.allow("ada", 0), true);
            eq("first limiter at 1", first.allow("ada", 1), false);
        });

        test("unique run: large input", () -> {
            // A cycle of 90 characters, with 3 and then 2 other characters planted.
            var sb = new StringBuilder(1_000_000);
            for (int i = 0; i < 1_000_000; i++) {
                int code = 37 + i % 90;
                if (i >= 300_000 && i < 300_003) {
                    code = 32 + i - 300_000;
                } else if (i >= 700_000 && i < 700_002) {
                    code = 35 + i - 700_000;
                }
                sb.append((char) code);
            }
            String s = sb.toString();
            int[] got = new int[1];
            within(1000, "longestUniqueRun on 1,000,000 characters", () -> got[0] = Solution.longestUniqueRun(s));
            eq(got[0], 93);
        });
        test("busiest window: large input", () -> {
            long[] timestamps = new long[1_000_000];
            long state = 1;
            long t = EPOCH;
            for (int i = 0; i < timestamps.length; i++) {
                timestamps[i] = t;
                state = state * 48_271 % 2_147_483_647;
                t += state % 7;
            }
            int[] got = new int[1];
            within(1000, "busiestWindow on 1,000,000 timestamps", () -> got[0] = Solution.busiestWindow(timestamps, 60_000));
            eq(got[0], 20_270);
        });
        test("limiter: large workload with one busy user", () -> {
            String[] names = new String[20_000];
            for (int k = 0; k < names.length; k++) {
                names[k] = "u" + k;
            }
            var limiter = new RateLimiter(500, 1000);
            int[] allowed = {0, 0}; // all calls, calls from the busy user
            within(1000, "300,000 calls", () -> {
                for (long i = 0; i < 300_000; i++) {
                    // Two of every three calls are from one busy user; the rest spread over 20,000 users.
                    boolean hot = i % 3 != 0;
                    if (limiter.allow(hot ? "hot" : names[(int) (i * 7919 % 20_000)], i)) {
                        allowed[0]++;
                        if (hot) {
                            allowed[1]++;
                        }
                    }
                }
            });
            eq("allowed calls", allowed[0], 250_000);
            eq("allowed calls from the busy user", allowed[1], 150_000);
        });
        runTests();
    }
}
