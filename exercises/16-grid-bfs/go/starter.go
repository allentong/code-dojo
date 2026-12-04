package main

// A grid is a slice of equal-length rows. '#' is a wall; every other character
// is walkable. Moves go up, down, left or right.

// ShortestRoute returns the steps from S to E, or -1 if E can't be reached.
// There is exactly one S and one E.
func ShortestRoute(grid []string) int {
	panic("TODO: implement ShortestRoute")
}

// CountZones returns the number of 4-connected regions of walkable cells.
func CountZones(grid []string) int {
	panic("TODO: implement CountZones")
}

// DistanceToCourier returns, for every cell, the steps to the nearest C.
// Walls and cells no courier can reach get -1.
func DistanceToCourier(grid []string) [][]int {
	panic("TODO: implement DistanceToCourier")
}
