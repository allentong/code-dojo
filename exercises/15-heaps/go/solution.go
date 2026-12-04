package main

import "container/heap"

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

// priorityQueue adapts a slice and an ordering to container/heap. less(a, b)
// says whether a belongs nearer the top than b.
type priorityQueue[T any] struct {
	items []T
	less  func(a, b T) bool
}

func (q *priorityQueue[T]) Len() int           { return len(q.items) }
func (q *priorityQueue[T]) Less(i, j int) bool { return q.less(q.items[i], q.items[j]) }
func (q *priorityQueue[T]) Swap(i, j int)      { q.items[i], q.items[j] = q.items[j], q.items[i] }
func (q *priorityQueue[T]) Push(x any)         { q.items = append(q.items, x.(T)) }
func (q *priorityQueue[T]) Pop() any {
	last := q.items[len(q.items)-1]
	q.items = q.items[:len(q.items)-1]
	return last
}
func (q *priorityQueue[T]) top() T { return q.items[0] }

func MergeStreams(streams [][]LogEntry) []LogEntry {
	type cursor struct{ stream, pos int }
	at := func(c cursor) int64 { return streams[c.stream][c.pos].TimestampMs }
	// One cursor per stream that still has entries. Equal timestamps go to
	// the lower stream index.
	heads := &priorityQueue[cursor]{less: func(a, b cursor) bool {
		return at(a) < at(b) || (at(a) == at(b) && a.stream < b.stream)
	}}
	total := 0
	for s, stream := range streams {
		total += len(stream)
		if len(stream) > 0 {
			heads.items = append(heads.items, cursor{s, 0})
		}
	}
	heap.Init(heads)

	merged := make([]LogEntry, 0, total)
	for heads.Len() > 0 {
		c := heap.Pop(heads).(cursor)
		merged = append(merged, streams[c.stream][c.pos])
		if c.pos+1 < len(streams[c.stream]) {
			heap.Push(heads, cursor{c.stream, c.pos + 1})
		}
	}
	return merged
}

// LatencyTracker keeps the smaller half of the values in lower (largest on
// top) and the larger half in upper (smallest on top). lower has as many
// values as upper, or one more, so the median is always at the top.
type LatencyTracker struct {
	lower, upper *priorityQueue[int]
}

func NewLatencyTracker() *LatencyTracker {
	return &LatencyTracker{
		lower: &priorityQueue[int]{less: func(a, b int) bool { return a > b }},
		upper: &priorityQueue[int]{less: func(a, b int) bool { return a < b }},
	}
}

func (t *LatencyTracker) Record(ms int) {
	if t.lower.Len() == 0 || ms <= t.lower.top() {
		heap.Push(t.lower, ms)
	} else {
		heap.Push(t.upper, ms)
	}
	if t.lower.Len() > t.upper.Len()+1 {
		heap.Push(t.upper, heap.Pop(t.lower))
	} else if t.upper.Len() > t.lower.Len() {
		heap.Push(t.lower, heap.Pop(t.upper))
	}
}

func (t *LatencyTracker) Median() float64 {
	if t.lower.Len() > t.upper.Len() {
		return float64(t.lower.top())
	}
	return (float64(t.lower.top()) + float64(t.upper.top())) / 2
}

func KClosest(drivers []Driver, x, y, k int) []string {
	type ranked struct {
		dist int64
		id   string
	}
	// A max-heap of the best k so far: the top is the worst of them, the one to drop.
	best := &priorityQueue[ranked]{less: func(a, b ranked) bool {
		return a.dist > b.dist || (a.dist == b.dist && a.id > b.id)
	}}
	for _, d := range drivers {
		dx, dy := int64(d.X-x), int64(d.Y-y)
		heap.Push(best, ranked{dx*dx + dy*dy, d.ID})
		if best.Len() > k {
			heap.Pop(best)
		}
	}

	ids := make([]string, best.Len())
	for i := len(ids) - 1; i >= 0; i-- {
		ids[i] = heap.Pop(best).(ranked).id
	}
	return ids
}
