package main

import (
	"cmp"
	"slices"
)

func Merge(intervals [][2]int) [][2]int {
	sorted := slices.Clone(intervals) // sorting in place would reorder the caller's slice
	slices.SortFunc(sorted, func(a, b [2]int) int { return cmp.Compare(a[0], b[0]) })

	var merged [][2]int
	for _, iv := range sorted {
		if n := len(merged); n > 0 && iv[0] <= merged[n-1][1] {
			merged[n-1][1] = max(merged[n-1][1], iv[1])
		} else {
			merged = append(merged, iv)
		}
	}
	return merged
}
