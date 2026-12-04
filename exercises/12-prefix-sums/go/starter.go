package main

// Flows answers net amounts over ranges of a ledger of daily amounts in cents.
type Flows struct {
	// your fields
}

// NewFlows builds the ledger once, in O(n).
func NewFlows(amounts []int64) *Flows {
	panic("TODO: implement NewFlows")
}

// Net returns the sum of amounts[from:to]: day from included, day to
// excluded. 0 <= from <= to <= len(amounts). O(1) per call.
func (f *Flows) Net(from, to int) int64 {
	panic("TODO: implement Net")
}

// CountPeriodsWithNet returns how many non-empty runs of consecutive days sum
// to exactly k.
func CountPeriodsWithNet(amounts []int64, k int64) int64 {
	panic("TODO: implement CountPeriodsWithNet")
}

// LongestBreakEven returns the length of the longest run of consecutive days
// that sums to 0, or 0 if there is none.
func LongestBreakEven(amounts []int64) int {
	panic("TODO: implement LongestBreakEven")
}
