package main

func LowerBound(xs []int, target int) int {
	// Invariant: everything in xs[:lo] is < target, everything in xs[hi:] is >= target.
	lo, hi := 0, len(xs)
	for lo < hi {
		mid := lo + (hi-lo)/2
		if xs[mid] < target {
			lo = mid + 1
		} else {
			hi = mid
		}
	}
	return lo
}
