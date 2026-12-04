package main

import (
	"slices"
	"strings"
)

func Bundles(prices []int, budget int) [][]int {
	sorted := slices.Clone(prices)
	slices.Sort(sorted)
	results := [][]int{}
	var bundle []int
	// Only prices from index from on may be added, so every bundle stays
	// ascending and no combination is built twice.
	var extend func(from, remaining int)
	extend = func(from, remaining int) {
		if remaining == 0 {
			results = append(results, append([]int{}, bundle...))
			return
		}
		for i := from; i < len(sorted) && sorted[i] <= remaining; i++ {
			bundle = append(bundle, sorted[i])
			extend(i, remaining-sorted[i])
			bundle = bundle[:len(bundle)-1]
		}
	}
	extend(0, budget)
	return results
}

func Orderings(items []string) [][]string {
	sorted := slices.Clone(items)
	slices.Sort(sorted)
	results := [][]string{}
	order := make([]string, 0, len(sorted))
	used := make([]bool, len(sorted))
	var extend func()
	extend = func() {
		if len(order) == len(sorted) {
			results = append(results, append([]string{}, order...))
			return
		}
		for i, item := range sorted {
			if used[i] {
				continue
			}
			used[i] = true
			order = append(order, item)
			extend()
			order = order[:len(order)-1]
			used[i] = false
		}
	}
	extend()
	return results
}

func SplitPhrase(text string, words []string) []string {
	results := []string{}
	var picked []string
	// deadEnd[i] is true once text[i:] is known to have no split. Without it, a
	// long text with no answer is explored exponentially many times.
	deadEnd := make([]bool, len(text)+1)
	// extend adds every split of text[start:] to results and reports whether
	// there was one.
	var extend func(start int) bool
	extend = func(start int) bool {
		if start == len(text) {
			results = append(results, strings.Join(picked, " "))
			return true
		}
		if deadEnd[start] {
			return false
		}
		found := false
		for _, word := range words {
			if strings.HasPrefix(text[start:], word) {
				picked = append(picked, word)
				if extend(start + len(word)) {
					found = true
				}
				picked = picked[:len(picked)-1]
			}
		}
		deadEnd[start] = !found
		return found
	}
	extend(0)
	slices.Sort(results)
	return results
}
