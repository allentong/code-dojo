package main

// Road is a one-way road. Costs are never negative. The tests use this type,
// keep it.
type Road struct {
	From, To int
	Cost     int64
}

// CheapestFrom returns the cheapest total cost from start to every node
// 0..n-1: 0 for start, -1 for nodes no route reaches.
func CheapestFrom(n int, roads []Road, start int) []int64 {
	panic("TODO: implement CheapestFrom")
}

// CheapestPath returns one cheapest route from start to goal as the nodes it
// visits ([]int{start} when they are equal) and true, or nil and false when no
// route reaches goal.
func CheapestPath(n int, roads []Road, start, goal int) ([]int, bool) {
	panic("TODO: implement CheapestPath")
}
