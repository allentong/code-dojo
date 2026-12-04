package main

type Flows struct {
	prefix []int64 // prefix[i] is the sum of the first i days, so prefix[0] == 0
}

func NewFlows(amounts []int64) *Flows {
	prefix := make([]int64, len(amounts)+1)
	for i, amount := range amounts {
		prefix[i+1] = prefix[i] + amount
	}
	return &Flows{prefix: prefix}
}

func (f *Flows) Net(from, to int) int64 {
	return f.prefix[to] - f.prefix[from]
}

func CountPeriodsWithNet(amounts []int64, k int64) int64 {
	// How often each prefix sum has appeared so far. The empty prefix counts
	// once, so periods that start on day 0 are found too.
	seen := map[int64]int64{0: 1}
	var prefix, count int64
	for _, amount := range amounts {
		prefix += amount
		// A period ending today sums to k when an earlier prefix is prefix - k.
		count += seen[prefix-k]
		seen[prefix]++
	}
	return count
}

func LongestBreakEven(amounts []int64) int {
	// The first index where each prefix sum appeared. Two equal prefixes mark
	// a run that sums to 0, and the earliest one gives the longest run.
	firstSeen := map[int64]int{0: 0}
	var prefix int64
	best := 0
	for i, amount := range amounts {
		prefix += amount
		if start, ok := firstSeen[prefix]; ok {
			best = max(best, i+1-start)
		} else {
			firstSeen[prefix] = i + 1
		}
	}
	return best
}
