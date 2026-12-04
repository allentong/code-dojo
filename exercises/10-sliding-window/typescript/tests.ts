import { eq, run, test, within } from "./dojo.js";
import { busiestWindow, longestUniqueRun, RateLimiter } from "./solution.js";

// Sends one user's requests in order and returns each decision.
function decide(limiter: RateLimiter, user: string, times: number[]): boolean[] {
  return times.map((now) => limiter.allow(user, now));
}

const EPOCH = 1_700_000_000_000;

test("unique run: empty string", () => eq(longestUniqueRun(""), 0));
test("unique run: one character", () => eq(longestUniqueRun("a"), 1));
test("unique run: all the same character", () => eq(longestUniqueRun("bbbbb"), 1));
test("unique run: classic examples", () => {
  eq(longestUniqueRun("abcabcbb"), 3, "abcabcbb");
  eq(longestUniqueRun("pwwkew"), 3, "pwwkew");
});
test("unique run: the whole string", () => eq(longestUniqueRun("abcdef"), 6));
test("unique run: a repeat from before the window doesn't shrink it", () => {
  eq(longestUniqueRun("abba"), 2, "abba");
  eq(longestUniqueRun("tmmzuxt"), 5, "tmmzuxt");
});
test("unique run: spaces and punctuation are characters", () => {
  eq(longestUniqueRun("ab, cd!"), 7, "ab, cd!");
  eq(longestUniqueRun("hi there"), 6, "hi there");
});
test("unique run: case matters", () => {
  eq(longestUniqueRun("aA"), 2, "aA");
  eq(longestUniqueRun("abcABCabc"), 6, "abcABCabc");
});

test("busiest window: no timestamps", () => eq(busiestWindow([], 1000), 0));
test("busiest window: one timestamp", () => eq(busiestWindow([5], 10), 1));
test("busiest window: everything in one window", () => eq(busiestWindow([0, 100, 200, 300], 1000), 4));
test("busiest window: the end of the window is excluded", () => {
  eq(busiestWindow([0, 1000], 1000), 1, "[0, 1000]");
  eq(busiestWindow([0, 999], 1000), 2, "[0, 999]");
});
test("busiest window: repeated timestamps", () => {
  eq(busiestWindow([7, 7, 7, 7], 1), 4, "[7, 7, 7, 7]");
  eq(busiestWindow([1, 1, 2, 2, 2, 3], 1), 3, "[1, 1, 2, 2, 2, 3]");
});
test("busiest window: the busiest stretch is in the middle", () => {
  const ts = [0, 10, 500, 510, 520, 530, 2000];
  eq(busiestWindow(ts, 100), 4, "windowMs 100");
  eq(busiestWindow(ts, 30), 3, "windowMs 30");
});
test("busiest window: epoch milliseconds", () => {
  eq(busiestWindow([EPOCH, EPOCH + 500, EPOCH + 1000, EPOCH + 1200], 1000), 3);
});
test("busiest window: a burst after a quiet stretch", () => eq(busiestWindow([0, 5000, 5001, 5002, 9000], 10), 3));

test("limiter: allows up to the limit", () => {
  eq(decide(new RateLimiter(3, 1000), "ada", [0, 1, 2, 3]), [true, true, true, false]);
});
test("limiter: the oldest request leaves the window", () => {
  eq(decide(new RateLimiter(2, 1000), "ada", [0, 500, 999, 1000, 1001, 1500]), [true, true, false, true, false, true]);
});
test("limiter: denied requests don't count", () => {
  eq(decide(new RateLimiter(1, 100), "ada", [0, 50, 99, 100, 150, 199, 200]), [true, false, false, true, false, false, true]);
});
test("limiter: users are independent", () => {
  const limiter = new RateLimiter(1, 1000);
  eq(limiter.allow("ada", 0), true, "ada at 0");
  eq(limiter.allow("grace", 0), true, "grace at 0");
  eq(limiter.allow("ada", 1), false, "ada at 1");
  eq(limiter.allow("linus", 1), true, "linus at 1");
  eq(limiter.allow("grace", 2), false, "grace at 2");
});
test("limiter: several calls at the same time", () => {
  eq(decide(new RateLimiter(2, 10), "ada", [5, 5, 5, 14, 15, 15, 15]), [true, true, false, false, true, true, false]);
});
test("limiter: a 1 ms window", () => {
  eq(decide(new RateLimiter(1, 1), "ada", [0, 0, 1, 1, 2]), [true, false, true, false, true]);
});
test("limiter: a long idle gap clears everything", () => {
  eq(
    decide(new RateLimiter(3, 1000), "ada", [0, 1, 2, 3, 1_000_000, 1_000_000, 1_000_000, 1_000_000]),
    [true, true, true, false, true, true, true, false],
  );
});
test("limiter: epoch milliseconds", () => {
  const times = [EPOCH, EPOCH + 1, EPOCH + 2, EPOCH + 60_000, EPOCH + 60_001, EPOCH + 60_002];
  eq(decide(new RateLimiter(2, 60_000), "ada", times), [true, true, false, true, true, false]);
});
test("limiter: separate limiters keep separate state", () => {
  const first = new RateLimiter(1, 1000);
  const second = new RateLimiter(1, 1000);
  eq(first.allow("ada", 0), true, "first limiter at 0");
  eq(second.allow("ada", 0), true, "second limiter at 0");
  eq(first.allow("ada", 1), false, "first limiter at 1");
});

test("unique run: large input", () => {
  // A cycle of 90 characters, with 3 and then 2 other characters planted.
  const chars: string[] = [];
  for (let i = 0; i < 1_000_000; i++) {
    let code = 37 + (i % 90);
    if (i >= 300_000 && i < 300_003) code = 32 + (i - 300_000);
    if (i >= 700_000 && i < 700_002) code = 35 + (i - 700_000);
    chars.push(String.fromCharCode(code));
  }
  const s = chars.join("");
  eq(within(1000, "longestUniqueRun on 1,000,000 characters", () => longestUniqueRun(s)), 93);
});
test("busiest window: large input", () => {
  const timestamps: number[] = [];
  let state = 1;
  let t = EPOCH;
  for (let i = 0; i < 1_000_000; i++) {
    timestamps.push(t);
    state = (state * 48271) % 2147483647;
    t += state % 7;
  }
  eq(within(1000, "busiestWindow on 1,000,000 timestamps", () => busiestWindow(timestamps, 60_000)), 20_270);
});
test("limiter: large workload with one busy user", () => {
  const names = Array.from({ length: 20_000 }, (_, k) => `u${k}`);
  const limiter = new RateLimiter(500, 1000);
  let allowed = 0;
  let hotAllowed = 0;
  within(1000, "300,000 calls", () => {
    for (let i = 0; i < 300_000; i++) {
      // Two of every three calls are from one busy user; the rest spread over 20,000 users.
      const hot = i % 3 !== 0;
      if (limiter.allow(hot ? "hot" : names[(i * 7919) % 20_000], i)) {
        allowed++;
        if (hot) hotAllowed++;
      }
    }
  });
  eq(allowed, 250_000, "allowed calls");
  eq(hotAllowed, 150_000, "allowed calls from the busy user");
});

await run();
