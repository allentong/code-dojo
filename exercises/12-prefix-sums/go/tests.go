package main

import "fmt"

func lcgStep(state int64) int64 {
	return state * 48_271 % 2_147_483_647
}

// randomInts returns n seeded pseudo-random integers in [lo, hi], the same in
// every language.
func randomInts(n int, seed, lo, hi int64) []int64 {
	out := make([]int64, n)
	state := seed
	for i := range out {
		state = lcgStep(state)
		out[i] = lo + state%(hi-lo+1)
	}
	return out
}

// boundedWalk returns amounts that move the balance between the levels 0,
// 100, ..., 600, so many periods net to 0 and the counts pass 2^31.
func boundedWalk(n int, seed int64) []int64 {
	out := make([]int64, n)
	state, level := seed, int64(0)
	for i := range out {
		state = lcgStep(state)
		nextLevel := state % 7 * 100
		out[i] = nextLevel - level
		level = nextLevel
	}
	return out
}

func bruteCount(amounts []int64, k int64) int64 {
	var count int64
	for i := range amounts {
		var sum int64
		for _, a := range amounts[i:] {
			sum += a
			if sum == k {
				count++
			}
		}
	}
	return count
}

func bruteLongest(amounts []int64) int {
	best := 0
	for i := range amounts {
		var sum int64
		for j := i; j < len(amounts); j++ {
			sum += amounts[j]
			if sum == 0 {
				best = max(best, j-i+1)
			}
		}
	}
	return best
}

func randomLedgers() [][]int64 {
	var ledgers [][]int64
	for _, seed := range []int64{3, 4, 5} {
		amounts := randomInts(300, seed, -3, 3)
		for i := range amounts {
			amounts[i] *= 100
		}
		ledgers = append(ledgers, amounts)
	}
	return ledgers
}

func main() {
	Test("net: example from the prompt", func() {
		flows := NewFlows([]int64{500, -200, 300, -1000, 250})
		EqualMsg("Net(0, 5)", flows.Net(0, 5), int64(-150))
		EqualMsg("Net(1, 3)", flows.Net(1, 3), int64(100))
		EqualMsg("Net(0, 1)", flows.Net(0, 1), int64(500))
		EqualMsg("Net(4, 5)", flows.Net(4, 5), int64(250))
	})
	Test("net: empty ranges are 0", func() {
		flows := NewFlows([]int64{500, -200, 300})
		for i := 0; i <= 3; i++ {
			EqualMsg(fmt.Sprintf("Net(%d, %d)", i, i), flows.Net(i, i), int64(0))
		}
	})
	Test("net: empty ledger", func() { Equal(NewFlows([]int64{}).Net(0, 0), int64(0)) })
	Test("net: single day", func() {
		flows := NewFlows([]int64{-750})
		EqualMsg("Net(0, 1)", flows.Net(0, 1), int64(-750))
		EqualMsg("Net(1, 1)", flows.Net(1, 1), int64(0))
	})
	Test("net: totals past 2^31", func() {
		flows := NewFlows([]int64{2_000_000_000, 2_000_000_000, 2_000_000_000, -1})
		EqualMsg("Net(0, 3)", flows.Net(0, 3), int64(6_000_000_000))
		EqualMsg("Net(1, 4)", flows.Net(1, 4), int64(3_999_999_999))
	})
	Test("net: 1,000,000 queries on 100,000 days within 2 s", func() {
		n := 100_000
		amounts := randomInts(n, 5, -10_000, 10_000)
		var total int64
		Within(2000, "building and 1,000,000 queries", func() {
			flows := NewFlows(amounts)
			state := int64(99)
			for range 1_000_000 {
				state = lcgStep(state)
				a := int(state % int64(n+1))
				state = lcgStep(state)
				b := int(state % int64(n+1))
				total += flows.Net(min(a, b), max(a, b))
			}
		})
		EqualMsg("sum of all answers", total, int64(-419_009_883_658))
	})

	Test("periods with net: example from the prompt", func() {
		Equal(CountPeriodsWithNet([]int64{100, -100, 100, -100}, 0), int64(4))
	})
	Test("periods with net: no days", func() { Equal(CountPeriodsWithNet([]int64{}, 0), int64(0)) })
	Test("periods with net: one day", func() {
		EqualMsg("k = 500", CountPeriodsWithNet([]int64{500}, 500), int64(1))
		EqualMsg("k = 0", CountPeriodsWithNet([]int64{500}, 0), int64(0))
	})
	Test("periods with net: periods that start on day 0", func() {
		Equal(CountPeriodsWithNet([]int64{300, 200, -500, 500}, 500), int64(3))
	})
	Test("periods with net: negative amounts", func() {
		Equal(CountPeriodsWithNet([]int64{100, -100, 100}, 100), int64(3))
	})
	Test("periods with net: negative target", func() {
		Equal(CountPeriodsWithNet([]int64{-100, -200, 300, -300}, -300), int64(3))
	})
	Test("periods with net: every run of zero days counts", func() {
		Equal(CountPeriodsWithNet([]int64{0, 0, 0, 0}, 0), int64(10))
	})
	Test("periods with net: matches brute force on random ledgers", func() {
		for i, amounts := range randomLedgers() {
			for _, k := range []int64{0, 100, -200, 700} {
				EqualMsg(fmt.Sprintf("ledger %d, k = %d", i, k), CountPeriodsWithNet(amounts, k), bruteCount(amounts, k))
			}
		}
	})
	Test("periods with net: 200,000 days within 2 s", func() {
		walk := boundedWalk(200_000, 7)
		drift := randomInts(200_000, 13, -500, 1000)
		var counts [3]int64
		Within(2000, "three counts over 200,000 days", func() {
			counts = [3]int64{CountPeriodsWithNet(walk, 0), CountPeriodsWithNet(walk, 300), CountPeriodsWithNet(drift, 1500)}
		})
		EqualMsg("bounded walk, k = 0", counts[0], int64(2_857_086_211))
		EqualMsg("bounded walk, k = 300", counts[1], int64(1_634_301_110))
		EqualMsg("random amounts, k = 1500", counts[2], int64(829))
	})

	Test("break-even: example from the prompt", func() {
		Equal(LongestBreakEven([]int64{300, -100, -200, 500, -500, 100}), 5)
	})
	Test("break-even: no days", func() { Equal(LongestBreakEven([]int64{}), 0) })
	Test("break-even: no run sums to 0", func() { Equal(LongestBreakEven([]int64{100, 200}), 0) })
	Test("break-even: one zero day", func() {
		EqualMsg("[0]", LongestBreakEven([]int64{0}), 1)
		EqualMsg("[100, 0, 100]", LongestBreakEven([]int64{100, 0, 100}), 1)
	})
	Test("break-even: the whole ledger", func() { Equal(LongestBreakEven([]int64{100, -100}), 2) })
	Test("break-even: a run in the middle", func() {
		Equal(LongestBreakEven([]int64{500, 100, -100, 200, -200}), 4)
	})
	Test("break-even: keeps the earliest start", func() {
		Equal(LongestBreakEven([]int64{100, -100, 100, -100}), 4)
	})
	Test("break-even: matches brute force on random ledgers", func() {
		for i, amounts := range randomLedgers() {
			EqualMsg(fmt.Sprintf("ledger %d", i), LongestBreakEven(amounts), bruteLongest(amounts))
		}
	})
	Test("break-even: 200,000 days within 2 s", func() {
		drift := randomInts(200_000, 17, -1000, 1200)
		walk := boundedWalk(200_000, 7)
		var lengths [2]int
		Within(2000, "two ledgers of 200,000 days", func() {
			lengths = [2]int{LongestBreakEven(drift), LongestBreakEven(walk)}
		})
		EqualMsg("random amounts", lengths[0], 531)
		EqualMsg("bounded walk", lengths[1], 199_997)
	})
	RunTests()
}
