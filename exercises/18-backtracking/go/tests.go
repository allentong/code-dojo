package main

import (
	"fmt"
	"slices"
	"strings"
)

func main() {
	// checkStrictlyIncreasing fails unless each list is lexicographically
	// smaller than the next.
	checkStrictlyIncreasing := func(lists [][]string) {
		for i := 1; i < len(lists); i++ {
			Check(slices.Compare(lists[i-1], lists[i]) < 0, "entries %d and %d are out of order or repeated", i-1, i)
		}
	}

	Test("bundles: budget 0 is one empty bundle", func() {
		got := Bundles([]int{3, 5}, 0)
		Check(len(got) == 1 && len(got[0]) == 0, "expected [[]] (one empty bundle), got %v", got)
	})
	Test("bundles: nothing fits", func() {
		EqualMsg("odd budget, even prices", Bundles([]int{4, 6}, 5), [][]int{})
		EqualMsg("every price is above the budget", Bundles([]int{7}, 3), [][]int{})
	})
	Test("bundles: a single price", func() { Equal(Bundles([]int{3}, 9), [][]int{{3, 3, 3}}) })
	Test("bundles: the classic example", func() {
		Equal(Bundles([]int{2, 3, 6, 7}, 7), [][]int{{2, 2, 3}, {7}})
	})
	Test("bundles: prices in any order", func() {
		Equal(Bundles([]int{5, 2, 3}, 8), [][]int{{2, 2, 2, 2}, {2, 3, 3}, {3, 5}})
	})
	Test("bundles: lexicographic order", func() {
		Equal(Bundles([]int{1, 2, 3}, 4), [][]int{{1, 1, 1, 1}, {1, 1, 2}, {1, 3}, {2, 2}})
	})
	Test("bundles: a bigger menu", func() {
		got := Bundles([]int{2, 3, 5, 7}, 40)
		EqualMsg("number of bundles", len(got), 90)
		twenty2s := make([]int, 20)
		for i := range twenty2s {
			twenty2s[i] = 2
		}
		EqualMsg("first bundle", got[0], twenty2s)
		EqualMsg("last bundle", got[len(got)-1], []int{5, 7, 7, 7, 7, 7})
		for i, bundle := range got {
			total := 0
			for _, p := range bundle {
				total += p
			}
			EqualMsg(fmt.Sprintf("total of %v", bundle), total, 40)
			Check(slices.IsSorted(bundle), "%v is not ascending", bundle)
			if i > 0 {
				Check(slices.Compare(got[i-1], bundle) < 0, "entries %d and %d are out of order or repeated", i-1, i)
			}
		}
	})
	Test("orderings: no items", func() {
		got := Orderings(nil)
		Check(len(got) == 1 && len(got[0]) == 0, "expected [[]] (one empty ordering), got %v", got)
	})
	Test("orderings: one item", func() { Equal(Orderings([]string{"pizza"}), [][]string{{"pizza"}}) })
	Test("orderings: three items in lexicographic order", func() {
		Equal(Orderings([]string{"pizza", "noodles", "curry"}), [][]string{
			{"curry", "noodles", "pizza"},
			{"curry", "pizza", "noodles"},
			{"noodles", "curry", "pizza"},
			{"noodles", "pizza", "curry"},
			{"pizza", "curry", "noodles"},
			{"pizza", "noodles", "curry"},
		})
	})
	Test("orderings: items that are prefixes of each other", func() {
		Equal(Orderings([]string{"ab", "a", "b"}), [][]string{
			{"a", "ab", "b"},
			{"a", "b", "ab"},
			{"ab", "a", "b"},
			{"ab", "b", "a"},
			{"b", "a", "ab"},
			{"b", "ab", "a"},
		})
	})
	Test("orderings: seven items", func() {
		items := []string{"tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"}
		got := Orderings(items)
		EqualMsg("number of orderings", len(got), 5040)
		EqualMsg("first", got[0], []string{"dumplings", "kebab", "naan", "pie", "rice", "soup", "tea"})
		EqualMsg("last", got[len(got)-1], []string{"tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"})
		checkStrictlyIncreasing(got)
		EqualMsg("the input is unchanged", items, []string{"tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"})
	})
	Test("split: a single word", func() {
		Equal(SplitPhrase("pizza", []string{"pizza", "pie"}), []string{"pizza"})
	})
	Test("split: two ways", func() {
		Equal(SplitPhrase("catsanddog", []string{"cat", "cats", "and", "sand", "dog"}),
			[]string{"cat sand dog", "cats and dog"})
	})
	Test("split: results are sorted", func() {
		Equal(SplitPhrase("pineapplepenapple", []string{"apple", "pen", "applepen", "pine", "pineapple"}),
			[]string{"pine apple pen apple", "pine applepen apple", "pineapple pen apple"})
	})
	Test("split: words can repeat", func() {
		Equal(SplitPhrase("noodlesnoodles", []string{"noodles"}), []string{"noodles noodles"})
		Equal(SplitPhrase("aaaa", []string{"a", "aa"}), []string{"a a a a", "a a aa", "a aa a", "aa a a", "aa aa"})
	})
	Test("split: no way to split", func() {
		Equal(SplitPhrase("catsandog", []string{"cat", "cats", "and", "sand", "dog"}), []string{})
		EqualMsg("empty dictionary", SplitPhrase("pizza", nil), []string{})
	})
	Test("split: 10,946 ways", func() {
		got := SplitPhrase(strings.Repeat("a", 20), []string{"a", "aa"})
		EqualMsg("number of splits", len(got), 10_946)
		EqualMsg("first", got[0], strings.TrimSpace(strings.Repeat("a ", 20)))
		EqualMsg("last", got[len(got)-1], strings.TrimSpace(strings.Repeat("aa ", 10)))
	})
	Test("split: 40 a's and a b, no answer, within 1 s", func() {
		text := strings.Repeat("a", 40) + "b"
		var got []string
		Within(1000, "splitting 40 a's and a b", func() {
			got = SplitPhrase(text, []string{"a", "aa", "aaa", "aaaa"})
		})
		Equal(got, []string{})
	})
	RunTests()
}
