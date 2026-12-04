package main

func main() {
	Test("fewest coins: amount 0 needs no coins", func() {
		Equal(FewestCoins([]int{1, 5, 10}, 0), 0)
		Equal(FewestCoins([]int{}, 0), 0)
	})
	Test("fewest coins: standard coins in any order", func() {
		Equal(FewestCoins([]int{1, 5, 10, 25}, 63), 6)
		Equal(FewestCoins([]int{25, 10, 5, 1}, 30), 2)
	})
	Test("fewest coins: largest coin first is not always best", func() {
		Equal(FewestCoins([]int{1, 3, 4}, 6), 2)
		Equal(FewestCoins([]int{1, 5, 6, 9}, 11), 2)
		Equal(FewestCoins([]int{6, 4}, 8), 2)
	})
	Test("fewest coins: impossible amounts give -1", func() {
		Equal(FewestCoins([]int{2}, 3), -1)
		Equal(FewestCoins([]int{5, 10}, 3), -1)
		Equal(FewestCoins([]int{}, 7), -1)
	})
	Test("fewest coins: one denomination", func() {
		Equal(FewestCoins([]int{7}, 7), 1)
		Equal(FewestCoins([]int{7}, 700), 100)
		Equal(FewestCoins([]int{7}, 701), -1)
	})
	Test("fewest coins: amount 10,000 within 2 s", func() {
		Within(2000, "two calls with amount 10,000", func() {
			Equal(FewestCoins([]int{83, 186, 408, 419}, 10_000), 25)
			Equal(FewestCoins([]int{1, 7, 23, 89, 233, 611}, 10_000), 20)
		})
	})
	Test("ways to pay: amount 0 has exactly one way", func() {
		Equal(WaysToPay([]int{1, 2, 5}, 0), 1)
		Equal(WaysToPay([]int{}, 0), 1)
	})
	Test("ways to pay: small examples", func() {
		Equal(WaysToPay([]int{1, 2, 5}, 5), 4)
		Equal(WaysToPay([]int{2, 5, 3, 6}, 10), 5)
	})
	Test("ways to pay: the order of coins doesn't matter", func() {
		Equal(WaysToPay([]int{1, 2}, 3), 2)
		Equal(WaysToPay([]int{2, 1}, 4), 3)
	})
	Test("ways to pay: no way to pay", func() {
		Equal(WaysToPay([]int{2}, 3), 0)
		Equal(WaysToPay([]int{5, 10}, 3), 0)
		Equal(WaysToPay([]int{}, 5), 0)
	})
	Test("ways to pay: amount 10,000 with eight coins (above 2^31) within 2 s", func() {
		var ways int64
		Within(2000, "WaysToPay with amount 10,000", func() {
			ways = WaysToPay([]int{1, 2, 5, 10, 20, 50, 100, 200}, 10_000)
		})
		Equal(ways, 1_133_873_304_647_601)
	})
	Test("best schedule: no slots", func() { Equal(BestSchedule([]int64{}), 0) })
	Test("best schedule: one slot", func() { Equal(BestSchedule([]int64{7}), 7) })
	Test("best schedule: two slots take the larger", func() {
		Equal(BestSchedule([]int64{3, 9}), 9)
		Equal(BestSchedule([]int64{9, 3}), 9)
	})
	Test("best schedule: every other slot", func() { Equal(BestSchedule([]int64{2, 7, 9, 3, 1}), 12) })
	Test("best schedule: skipping two slots in a row can win", func() {
		Equal(BestSchedule([]int64{5, 1, 1, 5}), 10)
		Equal(BestSchedule([]int64{2, 1, 1, 9, 1, 1, 9}), 20)
	})
	Test("best schedule: zero payouts", func() {
		Equal(BestSchedule([]int64{0, 0, 0}), 0)
		Equal(BestSchedule([]int64{0, 5, 0}), 5)
	})
	Test("best schedule: totals above 2^31", func() {
		Equal(BestSchedule([]int64{2_000_000_000, 1, 2_000_000_000, 1, 2_000_000_000}), 6_000_000_000)
	})
	Test("best schedule: 1,000,000 slots within 2 s", func() {
		payouts := make([]int64, 1_000_000)
		state := int64(1)
		for i := range payouts {
			state = state * 48_271 % 2_147_483_647
			payouts[i] = state % 10_000
		}
		var best int64
		Within(2000, "BestSchedule on 1,000,000 slots", func() { best = BestSchedule(payouts) })
		Equal(best, 2_933_008_602)
	})
	RunTests()
}
