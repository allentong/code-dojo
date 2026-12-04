package main

func main() {
	Test("empty slice", func() { Equal(LowerBound(nil, 5), 0) })
	Test("single element", func() {
		xs := []int{5}
		EqualMsg("target 4", LowerBound(xs, 4), 0)
		EqualMsg("target 5", LowerBound(xs, 5), 0)
		EqualMsg("target 6", LowerBound(xs, 6), 1)
	})
	Test("target below every element", func() { Equal(LowerBound([]int{1, 3, 3, 3, 7, 9}, 0), 0) })
	Test("target above every element", func() { Equal(LowerBound([]int{1, 3, 3, 3, 7, 9}, 10), 6) })
	Test("duplicates return the first match", func() { Equal(LowerBound([]int{1, 3, 3, 3, 7, 9}, 3), 1) })
	Test("target between elements", func() { Equal(LowerBound([]int{1, 3, 3, 3, 7, 9}, 4), 4) })
	Test("all elements equal", func() {
		xs := []int{2, 2, 2, 2}
		EqualMsg("target 1", LowerBound(xs, 1), 0)
		EqualMsg("target 2", LowerBound(xs, 2), 0)
		EqualMsg("target 3", LowerBound(xs, 3), 4)
	})
	Test("negative numbers", func() {
		xs := []int{-10, -5, 0, 5, 10}
		EqualMsg("target -7", LowerBound(xs, -7), 1)
		EqualMsg("target -10", LowerBound(xs, -10), 0)
		EqualMsg("target 11", LowerBound(xs, 11), 5)
	})
	Test("every target from -1 to 20 in [0, 2, ..., 18]", func() {
		xs := make([]int, 10)
		for i := range xs {
			xs[i] = 2 * i
		}
		for t := -1; t <= 20; t++ {
			got, want := LowerBound(xs, t), (t+1)/2
			Check(got == want, "target %d: expected %d, got %d", t, want, got)
		}
	})
	Test("200,000 lookups in 1,000,000 elements within 2 s", func() {
		xs := make([]int, 1_000_000)
		for i := range xs {
			xs[i] = 2 * i
		}
		Within(2000, "200,000 lookups", func() {
			for j := range 200_000 {
				q := j * 7919 % 2_000_001
				want := (q + 1) / 2
				if got := LowerBound(xs, q); got != want {
					Check(false, "target %d: expected %d, got %d", q, want, got)
				}
			}
		})
	})
	RunTests()
}
