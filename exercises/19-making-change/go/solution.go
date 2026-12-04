package main

func FewestCoins(coins []int, amount int) int {
	// fewest[a] is the fewest coins that make a, or -1 while a is unreachable.
	fewest := make([]int, amount+1)
	for a := 1; a <= amount; a++ {
		fewest[a] = -1
		for _, coin := range coins {
			if coin > a || fewest[a-coin] == -1 {
				continue
			}
			if fewest[a] == -1 || fewest[a-coin]+1 < fewest[a] {
				fewest[a] = fewest[a-coin] + 1
			}
		}
	}
	return fewest[amount]
}

func WaysToPay(coins []int, amount int) int64 {
	ways := make([]int64, amount+1)
	ways[0] = 1
	// Coins in the outer loop: every combination is built in one coin order, so it is counted once.
	for _, coin := range coins {
		for a := coin; a <= amount; a++ {
			ways[a] += ways[a-coin]
		}
	}
	return ways[amount]
}

func BestSchedule(payouts []int64) int64 {
	var best int64       // best total using the slots seen so far
	var bestBefore int64 // best total without the most recent slot
	for _, payout := range payouts {
		best, bestBefore = max(best, bestBefore+payout), best
	}
	return best
}
