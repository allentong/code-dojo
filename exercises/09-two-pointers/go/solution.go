package main

func Reconcile(a, b []int) (onlyInA, onlyInB []int) {
	i, j := 0, 0
	for i < len(a) && j < len(b) {
		switch {
		case a[i] == b[j]:
			i++
			j++
		case a[i] < b[j]:
			// b has passed a[i] without seeing it, so b doesn't have it.
			onlyInA = append(onlyInA, a[i])
			i++
		default:
			onlyInB = append(onlyInB, b[j])
			j++
		}
	}
	// At most one list has anything left, and none of it has a match.
	onlyInA = append(onlyInA, a[i:]...)
	onlyInB = append(onlyInB, b[j:]...)
	return onlyInA, onlyInB
}

func CountPairsAtMost(amounts []int64, limit int64) int64 {
	var count int64
	lo, hi := 0, len(amounts)-1
	for lo < hi {
		if amounts[lo]+amounts[hi] <= limit {
			// amounts[lo] also fits with every index between lo and hi.
			count += int64(hi - lo)
			lo++
		} else {
			// amounts[hi] is too big even for the smallest amount left.
			hi--
		}
	}
	return count
}
