package main

func main() {
	// rec runs Reconcile and checks both results.
	rec := func(a, b, wantA, wantB []int) {
		onlyInA, onlyInB := Reconcile(a, b)
		EqualMsg("onlyInA", onlyInA, wantA)
		EqualMsg("onlyInB", onlyInB, wantB)
	}

	Test("reconcile: both lists empty", func() { rec([]int{}, []int{}, []int{}, []int{}) })
	Test("reconcile: one list empty", func() {
		rec([]int{1, 2, 3}, []int{}, []int{1, 2, 3}, []int{})
		rec([]int{}, []int{4, 5}, []int{}, []int{4, 5})
	})
	Test("reconcile: identical lists", func() { rec([]int{2, 4, 6}, []int{2, 4, 6}, []int{}, []int{}) })
	Test("reconcile: interleaved ids", func() {
		rec([]int{1, 3, 5, 7}, []int{2, 3, 6, 7, 9}, []int{1, 5}, []int{2, 6, 9})
	})
	Test("reconcile: leftovers after one list runs out", func() {
		rec([]int{10, 20, 30, 40, 50}, []int{20}, []int{10, 30, 40, 50}, []int{})
		rec([]int{5}, []int{1, 2, 3, 5, 8, 13}, []int{}, []int{1, 2, 3, 8, 13})
	})
	Test("reconcile: disjoint ranges", func() {
		rec([]int{1, 2, 3}, []int{7, 8, 9}, []int{1, 2, 3}, []int{7, 8, 9})
		rec([]int{7, 8, 9}, []int{1, 2, 3}, []int{7, 8, 9}, []int{1, 2, 3})
	})
	Test("reconcile: single ids", func() {
		rec([]int{4}, []int{4}, []int{}, []int{})
		rec([]int{4}, []int{5}, []int{4}, []int{5})
	})

	Test("pairs: fewer than two amounts", func() {
		Equal(CountPairsAtMost([]int64{}, 100), 0)
		Equal(CountPairsAtMost([]int64{5}, 100), 0)
	})
	Test("pairs: small example", func() { Equal(CountPairsAtMost([]int64{1, 2, 3, 4, 5}, 6), 6) })
	Test("pairs: every pair fits", func() { Equal(CountPairsAtMost([]int64{1, 2, 3, 4}, 100), 6) })
	Test("pairs: no pair fits", func() { Equal(CountPairsAtMost([]int64{10, 20, 30}, 15), 0) })
	Test("pairs: repeated amounts count by index", func() {
		EqualMsg("limit 4", CountPairsAtMost([]int64{2, 2, 2, 2}, 4), 6)
		EqualMsg("limit 3", CountPairsAtMost([]int64{2, 2, 2, 2}, 3), 0)
	})
	Test("pairs: negative amounts", func() {
		amounts := []int64{-5, -2, 0, 3, 7}
		EqualMsg("limit 1", CountPairsAtMost(amounts, 1), 5)
		EqualMsg("limit -7", CountPairsAtMost(amounts, -7), 1)
		EqualMsg("limit -8", CountPairsAtMost(amounts, -8), 0)
	})
	Test("pairs: an amount is never paired with itself", func() {
		EqualMsg("[1, 5] limit 2", CountPairsAtMost([]int64{1, 5}, 2), 0)
		EqualMsg("[3, 3] limit 6", CountPairsAtMost([]int64{3, 3}, 6), 1)
	})
	Test("pairs: a sum equal to the limit counts", func() {
		EqualMsg("limit 0", CountPairsAtMost([]int64{-3, 3}, 0), 1)
		EqualMsg("limit -1", CountPairsAtMost([]int64{-3, 3}, -1), 0)
	})

	Test("reconcile: large lists in one pass", func() {
		n := 1_000_000
		a, b := make([]int, n), make([]int, n)
		var wantA, wantB []int
		for i := range n {
			a[i], b[i] = 2*i, 3*i
			if a[i]%3 != 0 {
				wantA = append(wantA, a[i])
			}
			if b[i]%2 != 0 || b[i] >= 2*n {
				wantB = append(wantB, b[i])
			}
		}
		var onlyInA, onlyInB []int
		Within(1000, "Reconcile on 1,000,000 ids each", func() { onlyInA, onlyInB = Reconcile(a, b) })
		EqualMsg("len(onlyInA)", len(onlyInA), len(wantA))
		EqualMsg("len(onlyInB)", len(onlyInB), len(wantB))
		EqualMsg("onlyInA", onlyInA, wantA)
		EqualMsg("onlyInB", onlyInB, wantB)
	})
	Test("pairs: large input, more than 2^31 pairs", func() {
		// -50,000 to 49,999, each twice.
		amounts := make([]int64, 200_000)
		for i := range amounts {
			amounts[i] = int64(i/2 - 50_000)
		}
		var count int64
		Within(1000, "CountPairsAtMost on 200,000 amounts", func() { count = CountPairsAtMost(amounts, 10) })
		Equal(count, 10_002_249_862)
	})
	RunTests()
}
