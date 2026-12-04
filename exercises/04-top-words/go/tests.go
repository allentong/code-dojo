package main

import "strings"

func main() {
	Test("empty text has no words", func() { Equal(TopWords("", 3), []WordCount{}) })
	Test("single word", func() { Equal(TopWords("hello", 1), []WordCount{{"hello", 1}}) })
	Test("most frequent first", func() {
		Equal(TopWords("The cat and the hat. THE END", 2), []WordCount{{"the", 3}, {"and", 1}})
	})
	Test("k = 0 returns nothing", func() { Equal(TopWords("a b c", 0), []WordCount{}) })
	Test("k larger than the number of distinct words returns them all", func() {
		Equal(TopWords("b a c b", 10), []WordCount{{"b", 2}, {"a", 1}, {"c", 1}})
	})
	Test("words are case-insensitive", func() { Equal(TopWords("Go GO go gO", 1), []WordCount{{"go", 4}}) })
	Test("digits, apostrophes and hyphens separate words", func() {
		Equal(TopWords("don't stop-me 2night abc123def", 3), []WordCount{{"abc", 1}, {"def", 1}, {"don", 1}})
	})
	Test("ties are broken alphabetically", func() {
		Equal(TopWords("pear apple pear apple fig", 3), []WordCount{{"apple", 2}, {"pear", 2}, {"fig", 1}})
	})
	Test("text with only separators has no words", func() { Equal(TopWords("123 !!! ---", 5), []WordCount{}) })
	Test("larger text (60,000 words)", func() {
		text := strings.Repeat("alpha beta beta gamma gamma gamma ", 10_000)
		Equal(TopWords(text, 2), []WordCount{{"gamma", 30_000}, {"beta", 20_000}})
	})
	RunTests()
}
