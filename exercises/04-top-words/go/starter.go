package main

// WordCount is one entry of the result. The tests use this type, keep it.
type WordCount struct {
	Word  string
	Count int
}

// TopWords returns the k most frequent words in text with their counts,
// highest count first, ties broken alphabetically. A word is a run of ASCII
// letters, reported in lowercase. Everything else separates words.
func TopWords(text string, k int) []WordCount {
	panic("TODO: implement TopWords")
}
