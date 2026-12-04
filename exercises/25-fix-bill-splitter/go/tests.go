package main

import (
	"errors"
	"fmt"
)

func main() {
	// shares expects success and returns the shares.
	shares := func(total int64, weights ...int) []int64 {
		got, err := Split(total, weights)
		Check(err == nil, "Split(%d, %v) returned error %v", total, weights, err)
		return got
	}

	Test("equal weights split evenly", func() {
		Equal(shares(1000, 1, 1), []int64{500, 500})
		Equal(shares(10000, 1, 1, 1, 1), []int64{2500, 2500, 2500, 2500})
	})
	Test("a single weight takes the whole total", func() { Equal(shares(999, 5), []int64{999}) })
	Test("zero weights get nothing", func() {
		Equal(shares(1000, 0, 3, 1), []int64{0, 750, 250})
		Equal(shares(10, 0, 1, 1, 0), []int64{0, 5, 5, 0})
	})
	Test("a zero total gives zero shares", func() { Equal(shares(0, 1, 2, 3), []int64{0, 0, 0}) })
	Test("no positive weight is an error", func() {
		for _, weights := range [][]int{{0, 0}, {}} {
			got, err := Split(100, weights)
			Check(errors.Is(err, ErrNoWeight), "Split(100, %v): expected ErrNoWeight, got %v", weights, err)
			Check(got == nil, "Split(100, %v): expected nil shares on error, got %v", weights, got)
		}
	})
	Test("shares always add up to the total", func() {
		cases := []struct {
			total   int64
			weights []int
		}{{7, []int{1, 1, 1}}, {-7, []int{1, 1, 1}}, {100, []int{1, 2}}, {-999, []int{3, 5, 7}}, {123457, []int{2, 3, 5, 7, 11}}}
		for _, c := range cases {
			var sum int64
			for _, share := range shares(c.total, c.weights...) {
				sum += share
			}
			EqualMsg(fmt.Sprintf("sum of Split(%d, %v)", c.total, c.weights), sum, c.total)
		}
	})
	Test("fewer cents than people", func() {
		Equal(shares(3, 1, 1, 1, 1, 1), []int64{1, 1, 1, 0, 0})
		Equal(shares(100, 1, 1, 1), []int64{34, 33, 33})
	})
	Test("the leftover cent goes to the largest remainder", func() { Equal(shares(100, 1, 2), []int64{33, 67}) })
	Test("leftover cents go to the largest remainders first", func() { Equal(shares(10, 1, 2, 4), []int64{1, 3, 6}) })
	Test("equal remainders go to the lower index", func() {
		Equal(shares(10, 2, 1, 1), []int64{5, 3, 2})
		Equal(shares(13, 2, 1, 1, 1), []int64{5, 3, 3, 2})
	})
	Test("percentages of a dollar split exactly", func() {
		Equal(shares(100, 71, 29), []int64{71, 29})
		Equal(shares(100, 17, 29, 54), []int64{17, 29, 54})
	})
	Test("large totals split exactly", func() {
		Equal(shares(10_000_000_000, 31, 69), []int64{3_100_000_000, 6_900_000_000})
	})
	Test("a negative total splits like a refund", func() {
		Equal(shares(-100, 1, 1, 1), []int64{-34, -33, -33})
		Equal(shares(-100, 1, 2), []int64{-33, -67})
	})
	Test("a negative total mirrors the positive split", func() {
		Equal(shares(-13, 2, 1, 1, 1), []int64{-5, -3, -3, -2})
		Equal(shares(-101, 1, 1), []int64{-51, -50})
		Equal(shares(-10, 1, 2, 4), []int64{-1, -3, -6})
	})
	Test("formatCents groups thousands with commas", func() {
		Equal(FormatCents(1_234_567), "$12,345.67")
		Equal(FormatCents(99_999), "$999.99")
		Equal(FormatCents(100_000_099), "$1,000,000.99")
		Equal(FormatCents(123_456_789_012), "$1,234,567,890.12")
	})
	Test("formatCents always shows two cent digits", func() {
		Equal(FormatCents(5), "$0.05")
		Equal(FormatCents(0), "$0.00")
		Equal(FormatCents(1205), "$12.05")
		Equal(FormatCents(100_000), "$1,000.00")
	})
	Test("formatCents puts the minus sign before the dollar sign", func() {
		Equal(FormatCents(-5), "-$0.05")
		Equal(FormatCents(-100_000), "-$1,000.00")
		Equal(FormatCents(-1_234_567), "-$12,345.67")
	})
	Test("200,000 weights within 1 second", func() {
		weights := make([]int, 200_000)
		for i := range weights {
			weights[i] = i * 7919 % 1000
		}
		var got []int64
		Within(1000, "split among 200,000 weights", func() { got = shares(1_234_567_891, weights...) })
		var sum, checksum int64
		for i, share := range got {
			sum += share
			checksum = (checksum + share*int64(i+1)) % 1_000_000_007
		}
		EqualMsg("sum of shares", sum, 1_234_567_891)
		EqualMsg("shares[1], shares[199999] and checksum", []int64{got[1], got[199_999], checksum}, []int64{11_357, 1001, 321_315_332})
	})
	RunTests()
}
