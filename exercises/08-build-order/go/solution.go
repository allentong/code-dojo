package main

import (
	"container/heap"
	"slices"
	"strings"
)

// CycleError lists every task that could not be scheduled, sorted
// alphabetically. The tests use this type, keep it.
type CycleError struct {
	Blocked []string
}

func (e *CycleError) Error() string {
	return "cycle among: " + strings.Join(e.Blocked, ", ")
}

func BuildOrder(tasks []string, deps [][2]string) ([]string, error) {
	// A repeated dependency adds the same edge twice: it is counted twice and
	// released twice, so it needs no special handling.
	unmet := make(map[string]int, len(tasks)) // prerequisites not yet run
	dependents := make(map[string][]string)
	for _, d := range deps {
		before, after := d[0], d[1]
		dependents[before] = append(dependents[before], after)
		unmet[after]++
	}

	ready := &minHeap{}
	for _, t := range tasks {
		if unmet[t] == 0 {
			heap.Push(ready, t)
		}
	}
	order := make([]string, 0, len(tasks))
	for ready.Len() > 0 {
		t := heap.Pop(ready).(string)
		order = append(order, t)
		for _, next := range dependents[t] {
			unmet[next]--
			if unmet[next] == 0 {
				heap.Push(ready, next)
			}
		}
	}

	if len(order) < len(tasks) {
		var blocked []string
		for _, t := range tasks {
			if unmet[t] > 0 {
				blocked = append(blocked, t)
			}
		}
		slices.Sort(blocked)
		return nil, &CycleError{Blocked: blocked}
	}
	return order, nil
}

// minHeap implements heap.Interface for strings, smallest first.
type minHeap []string

func (h minHeap) Len() int           { return len(h) }
func (h minHeap) Less(i, j int) bool { return h[i] < h[j] }
func (h minHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *minHeap) Push(x any)        { *h = append(*h, x.(string)) }
func (h *minHeap) Pop() any {
	old := *h
	last := old[len(old)-1]
	*h = old[:len(old)-1]
	return last
}
