package main

import (
	"container/heap"
	"slices"
)

// Road is a one-way road. Costs are never negative.
type Road struct {
	From, To int
	Cost     int64
}

func CheapestFrom(n int, roads []Road, start int) []int64 {
	cost, _ := dijkstra(n, roads, start)
	return cost
}

func CheapestPath(n int, roads []Road, start, goal int) ([]int, bool) {
	cost, prev := dijkstra(n, roads, start)
	if cost[goal] == -1 {
		return nil, false
	}
	path := []int{goal}
	for node := goal; node != start; {
		node = prev[node]
		path = append(path, node)
	}
	slices.Reverse(path)
	return path, true
}

// dijkstra returns the cheapest total from start to every node (-1 if no
// route reaches it) and, for each reached node, the node before it on one
// cheapest route.
func dijkstra(n int, roads []Road, start int) (cost []int64, prev []int) {
	outgoing := make([][]Road, n)
	for _, r := range roads {
		outgoing[r.From] = append(outgoing[r.From], r)
	}

	cost = make([]int64, n)
	for i := range cost {
		cost[i] = -1
	}
	prev = make([]int, n)
	cost[start] = 0
	queue := &entryHeap{{0, start}}
	for queue.Len() > 0 {
		cur := heap.Pop(queue).(entry)
		// A node can sit in the queue several times; only its cheapest entry counts.
		if cur.cost > cost[cur.node] {
			continue
		}
		for _, r := range outgoing[cur.node] {
			candidate := cur.cost + r.Cost
			if cost[r.To] == -1 || candidate < cost[r.To] {
				cost[r.To] = candidate
				prev[r.To] = cur.node
				heap.Push(queue, entry{candidate, r.To})
			}
		}
	}
	return cost, prev
}

type entry struct {
	cost int64
	node int
}

// entryHeap implements heap.Interface, cheapest entry first.
type entryHeap []entry

func (h entryHeap) Len() int           { return len(h) }
func (h entryHeap) Less(i, j int) bool { return h[i].cost < h[j].cost }
func (h entryHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *entryHeap) Push(x any)        { *h = append(*h, x.(entry)) }
func (h *entryHeap) Pop() any {
	old := *h
	last := old[len(old)-1]
	*h = old[:len(old)-1]
	return last
}
