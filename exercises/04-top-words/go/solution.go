package main

import (
	"cmp"
	"slices"
	"strings"
)

// WordCount is one entry of the result. The tests use this type, keep it.
type WordCount struct {
	Word  string
	Count int
}

func TopWords(text string, k int) []WordCount {
	notLetter := func(r rune) bool {
		return !('a' <= r && r <= 'z' || 'A' <= r && r <= 'Z')
	}
	counts := make(map[string]int)
	for _, word := range strings.FieldsFunc(text, notLetter) {
		counts[strings.ToLower(word)]++
	}

	words := make([]WordCount, 0, len(counts))
	for word, count := range counts {
		words = append(words, WordCount{Word: word, Count: count})
	}
	slices.SortFunc(words, func(a, b WordCount) int {
		return cmp.Or(
			cmp.Compare(b.Count, a.Count), // count, highest first
			strings.Compare(a.Word, b.Word),
		)
	})
	return words[:min(k, len(words))]
}
