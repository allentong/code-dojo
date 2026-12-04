package main

import (
	"fmt"
	"slices"
)

func main() {
	entry := func(timestampMs int64, message string) LogEntry { return LogEntry{timestampMs, message} }
	driver := func(id string, x, y int) Driver { return Driver{id, x, y} }
	// medians records each value in turn and returns the median after each one.
	medians := func(values ...int) []float64 {
		tracker := NewLatencyTracker()
		out := make([]float64, 0, len(values))
		for _, v := range values {
			tracker.Record(v)
			out = append(out, tracker.Median())
		}
		return out
	}

	Test("merge: no streams", func() {
		Equal(MergeStreams(nil), []LogEntry{})
	})
	Test("merge: empty streams are skipped", func() {
		Equal(MergeStreams([][]LogEntry{{}, {entry(1, "a")}, {}}), []LogEntry{entry(1, "a")})
		Equal(MergeStreams([][]LogEntry{{}, {}}), []LogEntry{})
	})
	Test("merge: interleaves two streams", func() {
		a := []LogEntry{entry(1, "a1"), entry(4, "a2"), entry(9, "a3")}
		b := []LogEntry{entry(2, "b1"), entry(3, "b2"), entry(10, "b3")}
		Equal(MergeStreams([][]LogEntry{a, b}), []LogEntry{
			entry(1, "a1"), entry(2, "b1"), entry(3, "b2"), entry(4, "a2"), entry(9, "a3"), entry(10, "b3"),
		})
	})
	Test("merge: equal timestamps keep stream order", func() {
		streams := [][]LogEntry{
			{entry(1, "a1"), entry(5, "a2"), entry(5, "a3")},
			{entry(5, "b1")},
			{entry(2, "c1"), entry(5, "c2")},
		}
		Equal(MergeStreams(streams), []LogEntry{
			entry(1, "a1"), entry(2, "c1"), entry(5, "a2"), entry(5, "a3"), entry(5, "b1"), entry(5, "c2"),
		})
	})
	Test("merge: 64-bit timestamps", func() {
		a := []LogEntry{entry(1_700_000_000_000, "a1"), entry(1_700_000_000_500, "a2")}
		b := []LogEntry{entry(1_699_999_999_999, "b1"), entry(1_700_000_000_250, "b2")}
		Equal(MergeStreams([][]LogEntry{a, b}), []LogEntry{
			entry(1_699_999_999_999, "b1"),
			entry(1_700_000_000_000, "a1"),
			entry(1_700_000_000_250, "b2"),
			entry(1_700_000_000_500, "a2"),
		})
	})
	Test("merge: 5,000 streams of 40 entries", func() {
		streams := make([][]LogEntry, 5000)
		var expected []LogEntry
		for s := range streams {
			message := fmt.Sprintf("s%d", s)
			for j := range 40 {
				streams[s] = append(streams[s], entry(int64(j*1000+(s*7919+j*104_729)%1000), message))
			}
			expected = append(expected, streams[s]...)
		}
		// A stable sort of all entries in stream order gives the expected merge.
		slices.SortStableFunc(expected, func(a, b LogEntry) int { return int(a.TimestampMs - b.TimestampMs) })
		var merged []LogEntry
		Within(500, "merging 200,000 entries", func() { merged = MergeStreams(streams) })
		EqualMsg("length", len(merged), 200_000)
		for i := range merged {
			if merged[i] != expected[i] {
				EqualMsg(fmt.Sprintf("entry %d", i), merged[i], expected[i])
			}
		}
	})
	Test("median: a single value", func() {
		Equal(medians(42), []float64{42})
	})
	Test("median: even count averages the middle two", func() {
		Equal(medians(1, 2, 10, 4), []float64{1, 1.5, 2, 3})
	})
	Test("median: unsorted input with duplicates", func() {
		Equal(medians(7, 3, 3, 9, 1, 3), []float64{7, 5, 3, 5, 3, 3})
	})
	Test("median: falling then rising values", func() {
		Equal(medians(5, 4, 3, 2, 1, 6, 7, 8, 9, 10), []float64{5, 4.5, 4, 3.5, 3, 3.5, 4, 4.5, 5, 5.5})
	})
	Test("median: large values don't overflow", func() {
		Equal(medians(2_000_000_000, 2_100_000_000, 0), []float64{2_000_000_000, 2_050_000_000, 2_000_000_000})
		Equal(medians(0, 0), []float64{0, 0})
	})
	Test("median: 200,000 records with a median after each", func() {
		tracker := NewLatencyTracker()
		sum := 0.0
		Within(300, "200,000 records and medians", func() {
			state := 1
			for range 200_000 {
				state = state * 48271 % 2147483647
				tracker.Record(state % 100_000)
				sum += tracker.Median()
			}
		})
		EqualMsg("sum of the medians", sum, 10_002_450_897.5)
	})
	Test("closest: nearest first", func() {
		drivers := []Driver{driver("ada", 1, 1), driver("grace", 5, 5), driver("linus", -2, 0), driver("ken", 0, 3)}
		Equal(KClosest(drivers, 0, 0, 2), []string{"ada", "linus"})
		Equal(KClosest(drivers, 0, 0, 3), []string{"ada", "linus", "ken"})
	})
	Test("closest: ties go to the smaller id", func() {
		drivers := []Driver{
			driver("noor", 0, 5),
			driver("linus", 4, -3),
			driver("grace", 5, 0),
			driver("ada", 3, 4),
			driver("alan", 1, -1),
		}
		Equal(KClosest(drivers, 0, 0, 3), []string{"alan", "ada", "grace"})
		Equal(KClosest(drivers, 0, 0, 5), []string{"alan", "ada", "grace", "linus", "noor"})
	})
	Test("closest: k larger than the number of drivers", func() {
		Equal(KClosest([]Driver{driver("grace", 2, 2), driver("ada", 1, 0)}, 0, 0, 5), []string{"ada", "grace"})
	})
	Test("closest: k = 0 and no drivers", func() {
		Equal(KClosest([]Driver{driver("ada", 0, 0)}, 0, 0, 0), []string{})
		Equal(KClosest(nil, 3, 4, 2), []string{})
	})
	Test("closest: pickup point away from the origin", func() {
		drivers := []Driver{
			driver("grace", 0, 0),
			driver("ken", -20, -3),
			driver("ada", -10, 7),
			driver("edsger", -5, 7),
			driver("linus", -12, 10),
		}
		Equal(KClosest(drivers, -10, 7, 4), []string{"ada", "linus", "edsger", "grace"})
	})
	Test("closest: distances need 64 bits", func() {
		drivers := []Driver{
			driver("ada", 31_000_000, -2_000_000),
			driver("grace", 1_000_000, 27_000_000),
			driver("linus", -20_000_000, -20_000_000),
			driver("ken", 25_000_000, 15_000_000),
		}
		Equal(KClosest(drivers, 1_000_000, -2_000_000, 3), []string{"linus", "grace", "ken"})
	})
	RunTests()
}
