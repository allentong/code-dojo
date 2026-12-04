package main

// LogEntry is one log line: when it happened (milliseconds since the epoch)
// and its text.
type LogEntry struct {
	TimestampMs int64
	Message     string
}

type Driver struct {
	ID   string
	X, Y int
}

// MergeStreams merges streams that are each sorted by timestamp into one
// sorted list. Equal timestamps: lower stream index first, then original order.
func MergeStreams(streams [][]LogEntry) []LogEntry {
	panic("TODO: implement MergeStreams")
}

// LatencyTracker records latencies and reports the median of everything
// recorded so far.
type LatencyTracker struct {
	// your fields
}

func NewLatencyTracker() *LatencyTracker {
	panic("TODO: implement NewLatencyTracker")
}

func (t *LatencyTracker) Record(ms int) {
	panic("TODO: implement Record")
}

// Median returns the middle value, or the average of the two middle values
// when the count is even. Only called after at least one Record.
func (t *LatencyTracker) Median() float64 {
	panic("TODO: implement Median")
}

// KClosest returns the ids of the k drivers nearest to (x, y), nearest first,
// ties by id.
func KClosest(drivers []Driver, x, y, k int) []string {
	panic("TODO: implement KClosest")
}
