package main

import "slices"

func main() {
	Test("empty input", func() { Equal(Merge(nil), [][2]int{}) })
	Test("single interval", func() { Equal(Merge([][2]int{{1, 3}}), [][2]int{{1, 3}}) })
	Test("overlapping intervals merge", func() {
		Equal(Merge([][2]int{{1, 3}, {2, 6}, {8, 10}, {15, 18}}), [][2]int{{1, 6}, {8, 10}, {15, 18}})
	})
	Test("touching intervals merge", func() { Equal(Merge([][2]int{{1, 4}, {4, 5}}), [][2]int{{1, 5}}) })
	Test("a gap stays a gap", func() { Equal(Merge([][2]int{{1, 2}, {3, 4}}), [][2]int{{1, 2}, {3, 4}}) })
	Test("contained intervals disappear", func() {
		Equal(Merge([][2]int{{1, 10}, {2, 3}, {4, 5}}), [][2]int{{1, 10}})
	})
	Test("unsorted input", func() {
		Equal(Merge([][2]int{{8, 9}, {1, 3}, {2, 4}, {6, 7}}), [][2]int{{1, 4}, {6, 7}, {8, 9}})
	})
	Test("duplicate intervals", func() { Equal(Merge([][2]int{{2, 3}, {2, 3}}), [][2]int{{2, 3}}) })
	Test("negative and zero-width intervals", func() {
		Equal(Merge([][2]int{{-5, -1}, {-1, -1}, {0, 0}}), [][2]int{{-5, -1}, {0, 0}})
	})
	Test("a chain of touching intervals becomes one", func() {
		Equal(Merge([][2]int{{1, 2}, {2, 3}, {3, 4}, {4, 5}}), [][2]int{{1, 5}})
	})
	Test("input is not modified", func() {
		input := [][2]int{{8, 9}, {1, 3}, {2, 4}, {6, 7}}
		before := slices.Clone(input)
		Merge(input)
		Equal(input, before)
	})
	Test("10,000 shuffled touching intervals merge into one", func() {
		const n = 10_000
		intervals := make([][2]int, n)
		for i := range intervals {
			start := i * 7_919 % n // 7,919 is prime, so this visits every start once
			intervals[i] = [2]int{start, start + 1}
		}
		Equal(Merge(intervals), [][2]int{{0, n}})
	})
	RunTests()
}
