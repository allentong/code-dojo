package main

import "fmt"

// randomInts returns n seeded pseudo-random integers in [lo, hi], the same in
// every language.
func randomInts(n, seed, lo, hi int) []int {
	out := make([]int, n)
	state := seed
	for i := range out {
		state = state * 48_271 % 2_147_483_647
		out[i] = lo + state%(hi-lo+1)
	}
	return out
}

// valley returns n values (n even) falling from n/2 to 1, then rising from 1
// to n/2.
func valley(n int) []int {
	half := n / 2
	out := make([]int, n)
	for i := range out {
		if i < half {
			out[i] = half - i
		} else {
			out[i] = i - half + 1
		}
	}
	return out
}

// sameInts reports the first differing index instead of printing a million
// values.
func sameInts(what string, actual, expected []int) {
	EqualMsg(what+" length", len(actual), len(expected))
	for i := range expected {
		if actual[i] != expected[i] {
			EqualMsg(fmt.Sprintf("%s[%d]", what, i), actual[i], expected[i])
		}
	}
}

func bruteDays(prices []int) []int {
	out := make([]int, len(prices))
	for i := range prices {
		for j := i + 1; j < len(prices); j++ {
			if prices[j] > prices[i] {
				out[i] = j - i
				break
			}
		}
	}
	return out
}

func bruteRollingMax(values []int, k int) []int {
	var out []int
	for i := 0; i+k <= len(values); i++ {
		best := values[i]
		for _, v := range values[i : i+k] {
			best = max(best, v)
		}
		out = append(out, best)
	}
	return out
}

func bruteRectangle(heights []int) int64 {
	var best int64
	for i := range heights {
		low := heights[i]
		for j := i; j < len(heights); j++ {
			low = min(low, heights[j])
			best = max(best, int64(low)*int64(j-i+1))
		}
	}
	return best
}

func main() {
	Test("days until higher: example from the prompt", func() {
		Equal(DaysUntilHigher([]int{73, 74, 75, 71, 69, 72, 76, 73}), []int{1, 1, 4, 2, 1, 1, 0, 0})
	})
	Test("days until higher: no days", func() { Equal(DaysUntilHigher([]int{}), []int{}) })
	Test("days until higher: one day", func() { Equal(DaysUntilHigher([]int{5}), []int{0}) })
	Test("days until higher: an equal price is not higher", func() {
		EqualMsg("[3, 3, 3]", DaysUntilHigher([]int{3, 3, 3}), []int{0, 0, 0})
		EqualMsg("[3, 3, 4]", DaysUntilHigher([]int{3, 3, 4}), []int{2, 1, 0})
	})
	Test("days until higher: falling prices all wait for the last day", func() {
		Equal(DaysUntilHigher([]int{5, 4, 3, 2, 1, 6}), []int{5, 4, 3, 2, 1, 0})
	})
	Test("days until higher: rising prices wait one day each", func() {
		Equal(DaysUntilHigher([]int{1, 2, 3, 4}), []int{1, 1, 1, 0})
	})
	Test("days until higher: matches brute force on 2,000 random prices", func() {
		prices := randomInts(2000, 11, 1, 50)
		sameInts("days", DaysUntilHigher(prices), bruteDays(prices))
	})
	Test("days until higher: 1,000,000 days within 2 s", func() {
		n := 1_000_000
		half := n / 2
		prices := valley(n)
		expected := make([]int, n)
		for i := 1; i < n-1; i++ {
			if i < half {
				expected[i] = n - 2*i
			} else {
				expected[i] = 1
			}
		}
		var got []int
		Within(2000, "1,000,000 days", func() { got = DaysUntilHigher(prices) })
		sameInts("days", got, expected)
	})

	Test("rolling max: example from the prompt", func() {
		Equal(RollingMax([]int{1, 3, -1, -3, 5, 3, 6, 7}, 3), []int{3, 3, 5, 5, 6, 7})
	})
	Test("rolling max: a window of 1 returns the values", func() {
		Equal(RollingMax([]int{4, -2, 7}, 1), []int{4, -2, 7})
	})
	Test("rolling max: one window covers every value", func() {
		Equal(RollingMax([]int{4, -2, 7, 1}, 4), []int{7})
	})
	Test("rolling max: one value", func() { Equal(RollingMax([]int{7}, 1), []int{7}) })
	Test("rolling max: repeated values", func() {
		EqualMsg("[5, 5, 1, 1], k = 2", RollingMax([]int{5, 5, 1, 1}, 2), []int{5, 5, 1})
		EqualMsg("[4, 4, 4, 2, 4], k = 3", RollingMax([]int{4, 4, 4, 2, 4}, 3), []int{4, 4, 4})
	})
	Test("rolling max: negative values", func() {
		Equal(RollingMax([]int{-5, -2, -8, -1}, 2), []int{-2, -2, -1})
	})
	Test("rolling max: matches brute force on 2,000 random values", func() {
		values := randomInts(2000, 23, -1000, 1000)
		for _, k := range []int{1, 2, 3, 10, 100, 1999, 2000} {
			sameInts(fmt.Sprintf("k = %d", k), RollingMax(values, k), bruteRollingMax(values, k))
		}
	})
	Test("rolling max: 1,000,000 values, window 100,000, within 2 s", func() {
		n, k := 1_000_000, 100_000
		values := valley(n)
		// In a valley the max of a window is at one of its two ends.
		expected := make([]int, n-k+1)
		for i := range expected {
			expected[i] = max(values[i], values[i+k-1])
		}
		var got []int
		Within(2000, "1,000,000 values", func() { got = RollingMax(values, k) })
		sameInts("maxes", got, expected)
	})

	Test("largest rectangle: example from the prompt", func() {
		Equal(LargestRectangle([]int{2, 1, 5, 6, 2, 3}), int64(10))
	})
	Test("largest rectangle: no bars", func() { Equal(LargestRectangle([]int{}), int64(0)) })
	Test("largest rectangle: one bar", func() { Equal(LargestRectangle([]int{7}), int64(7)) })
	Test("largest rectangle: zero heights", func() { Equal(LargestRectangle([]int{0, 0, 0}), int64(0)) })
	Test("largest rectangle: equal heights", func() { Equal(LargestRectangle([]int{3, 3, 3, 3}), int64(12)) })
	Test("largest rectangle: rising and falling bars", func() {
		EqualMsg("rising", LargestRectangle([]int{1, 2, 3, 4, 5}), int64(9))
		EqualMsg("falling", LargestRectangle([]int{5, 4, 3, 2, 1}), int64(9))
		EqualMsg("[2, 4]", LargestRectangle([]int{2, 4}), int64(4))
	})
	Test("largest rectangle: a zero bar splits the chart", func() {
		Equal(LargestRectangle([]int{4, 4, 0, 3, 3, 3}), int64(9))
	})
	Test("largest rectangle: area past 2^31", func() {
		Equal(LargestRectangle([]int{2_000_000_000, 2_000_000_000}), int64(4_000_000_000))
	})
	Test("largest rectangle: matches brute force on 500 random bars", func() {
		heights := randomInts(500, 37, 0, 30)
		Equal(LargestRectangle(heights), bruteRectangle(heights))
	})
	Test("largest rectangle: 1,000,000 bars within 2 s", func() {
		heights := valley(1_000_000)
		var got int64
		Within(2000, "1,000,000 bars", func() { got = LargestRectangle(heights) })
		Equal(got, int64(62_500_250_000))
	})
	RunTests()
}
