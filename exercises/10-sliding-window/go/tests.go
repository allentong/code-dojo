package main

import "fmt"

const epoch int64 = 1_700_000_000_000

// decide sends one user's requests in order and returns each decision.
func decide(limiter *RateLimiter, user string, times ...int64) []bool {
	out := make([]bool, len(times))
	for i, now := range times {
		out[i] = limiter.Allow(user, now)
	}
	return out
}

func main() {
	Test("unique run: empty string", func() { Equal(LongestUniqueRun(""), 0) })
	Test("unique run: one character", func() { Equal(LongestUniqueRun("a"), 1) })
	Test("unique run: all the same character", func() { Equal(LongestUniqueRun("bbbbb"), 1) })
	Test("unique run: classic examples", func() {
		EqualMsg("abcabcbb", LongestUniqueRun("abcabcbb"), 3)
		EqualMsg("pwwkew", LongestUniqueRun("pwwkew"), 3)
	})
	Test("unique run: the whole string", func() { Equal(LongestUniqueRun("abcdef"), 6) })
	Test("unique run: a repeat from before the window doesn't shrink it", func() {
		EqualMsg("abba", LongestUniqueRun("abba"), 2)
		EqualMsg("tmmzuxt", LongestUniqueRun("tmmzuxt"), 5)
	})
	Test("unique run: spaces and punctuation are characters", func() {
		EqualMsg("ab, cd!", LongestUniqueRun("ab, cd!"), 7)
		EqualMsg("hi there", LongestUniqueRun("hi there"), 6)
	})
	Test("unique run: case matters", func() {
		EqualMsg("aA", LongestUniqueRun("aA"), 2)
		EqualMsg("abcABCabc", LongestUniqueRun("abcABCabc"), 6)
	})

	Test("busiest window: no timestamps", func() { Equal(BusiestWindow([]int64{}, 1000), 0) })
	Test("busiest window: one timestamp", func() { Equal(BusiestWindow([]int64{5}, 10), 1) })
	Test("busiest window: everything in one window", func() {
		Equal(BusiestWindow([]int64{0, 100, 200, 300}, 1000), 4)
	})
	Test("busiest window: the end of the window is excluded", func() {
		EqualMsg("[0, 1000]", BusiestWindow([]int64{0, 1000}, 1000), 1)
		EqualMsg("[0, 999]", BusiestWindow([]int64{0, 999}, 1000), 2)
	})
	Test("busiest window: repeated timestamps", func() {
		EqualMsg("[7, 7, 7, 7]", BusiestWindow([]int64{7, 7, 7, 7}, 1), 4)
		EqualMsg("[1, 1, 2, 2, 2, 3]", BusiestWindow([]int64{1, 1, 2, 2, 2, 3}, 1), 3)
	})
	Test("busiest window: the busiest stretch is in the middle", func() {
		ts := []int64{0, 10, 500, 510, 520, 530, 2000}
		EqualMsg("windowMs 100", BusiestWindow(ts, 100), 4)
		EqualMsg("windowMs 30", BusiestWindow(ts, 30), 3)
	})
	Test("busiest window: epoch milliseconds", func() {
		Equal(BusiestWindow([]int64{epoch, epoch + 500, epoch + 1000, epoch + 1200}, 1000), 3)
	})
	Test("busiest window: a burst after a quiet stretch", func() {
		Equal(BusiestWindow([]int64{0, 5000, 5001, 5002, 9000}, 10), 3)
	})

	Test("limiter: allows up to the limit", func() {
		Equal(decide(NewRateLimiter(3, 1000), "ada", 0, 1, 2, 3), []bool{true, true, true, false})
	})
	Test("limiter: the oldest request leaves the window", func() {
		Equal(decide(NewRateLimiter(2, 1000), "ada", 0, 500, 999, 1000, 1001, 1500),
			[]bool{true, true, false, true, false, true})
	})
	Test("limiter: denied requests don't count", func() {
		Equal(decide(NewRateLimiter(1, 100), "ada", 0, 50, 99, 100, 150, 199, 200),
			[]bool{true, false, false, true, false, false, true})
	})
	Test("limiter: users are independent", func() {
		limiter := NewRateLimiter(1, 1000)
		EqualMsg("ada at 0", limiter.Allow("ada", 0), true)
		EqualMsg("grace at 0", limiter.Allow("grace", 0), true)
		EqualMsg("ada at 1", limiter.Allow("ada", 1), false)
		EqualMsg("linus at 1", limiter.Allow("linus", 1), true)
		EqualMsg("grace at 2", limiter.Allow("grace", 2), false)
	})
	Test("limiter: several calls at the same time", func() {
		Equal(decide(NewRateLimiter(2, 10), "ada", 5, 5, 5, 14, 15, 15, 15),
			[]bool{true, true, false, false, true, true, false})
	})
	Test("limiter: a 1 ms window", func() {
		Equal(decide(NewRateLimiter(1, 1), "ada", 0, 0, 1, 1, 2), []bool{true, false, true, false, true})
	})
	Test("limiter: a long idle gap clears everything", func() {
		Equal(decide(NewRateLimiter(3, 1000), "ada", 0, 1, 2, 3, 1_000_000, 1_000_000, 1_000_000, 1_000_000),
			[]bool{true, true, true, false, true, true, true, false})
	})
	Test("limiter: epoch milliseconds", func() {
		Equal(decide(NewRateLimiter(2, 60_000), "ada", epoch, epoch+1, epoch+2, epoch+60_000, epoch+60_001, epoch+60_002),
			[]bool{true, true, false, true, true, false})
	})
	Test("limiter: separate limiters keep separate state", func() {
		first, second := NewRateLimiter(1, 1000), NewRateLimiter(1, 1000)
		EqualMsg("first limiter at 0", first.Allow("ada", 0), true)
		EqualMsg("second limiter at 0", second.Allow("ada", 0), true)
		EqualMsg("first limiter at 1", first.Allow("ada", 1), false)
	})

	Test("unique run: large input", func() {
		// A cycle of 90 characters, with 3 and then 2 other characters planted.
		buf := make([]byte, 1_000_000)
		for i := range buf {
			switch {
			case i >= 300_000 && i < 300_003:
				buf[i] = byte(32 + i - 300_000)
			case i >= 700_000 && i < 700_002:
				buf[i] = byte(35 + i - 700_000)
			default:
				buf[i] = byte(37 + i%90)
			}
		}
		s := string(buf)
		var got int
		Within(1000, "LongestUniqueRun on 1,000,000 characters", func() { got = LongestUniqueRun(s) })
		Equal(got, 93)
	})
	Test("busiest window: large input", func() {
		timestamps := make([]int64, 1_000_000)
		state, t := int64(1), epoch
		for i := range timestamps {
			timestamps[i] = t
			state = state * 48_271 % 2_147_483_647
			t += state % 7
		}
		var got int
		Within(1000, "BusiestWindow on 1,000,000 timestamps", func() { got = BusiestWindow(timestamps, 60_000) })
		Equal(got, 20_270)
	})
	Test("limiter: large workload with one busy user", func() {
		names := make([]string, 20_000)
		for k := range names {
			names[k] = fmt.Sprintf("u%d", k)
		}
		limiter := NewRateLimiter(500, 1000)
		allowed, hotAllowed := 0, 0
		Within(1000, "300,000 calls", func() {
			for i := range int64(300_000) {
				// Two of every three calls are from one busy user; the rest spread over 20,000 users.
				hot := i%3 != 0
				user := "hot"
				if !hot {
					user = names[i*7919%20_000]
				}
				if limiter.Allow(user, i) {
					allowed++
					if hot {
						hotAllowed++
					}
				}
			}
		})
		EqualMsg("allowed calls", allowed, 250_000)
		EqualMsg("allowed calls from the busy user", hotAllowed, 150_000)
	})
	RunTests()
}
