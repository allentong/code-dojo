package main

type cell struct{ r, c int }

var steps = [4]cell{{-1, 0}, {1, 0}, {0, -1}, {0, 1}}

// neighbours returns the walkable cells next to p.
func neighbours(grid []string, p cell) []cell {
	out := make([]cell, 0, 4)
	for _, d := range steps {
		n := cell{p.r + d.r, p.c + d.c}
		if n.r >= 0 && n.r < len(grid) && n.c >= 0 && n.c < len(grid[n.r]) && grid[n.r][n.c] != '#' {
			out = append(out, n)
		}
	}
	return out
}

func cellsWith(grid []string, ch byte) []cell {
	var found []cell
	for r, row := range grid {
		for c := range len(row) {
			if row[c] == ch {
				found = append(found, cell{r, c})
			}
		}
	}
	return found
}

// distancesFrom runs a breadth-first search from every source at once. It
// returns each cell's steps to the nearest source, or -1 where no source can
// reach.
func distancesFrom(grid []string, sources []cell) [][]int {
	dist := make([][]int, len(grid))
	for r, row := range grid {
		dist[r] = make([]int, len(row))
		for c := range dist[r] {
			dist[r][c] = -1
		}
	}
	queue := make([]cell, 0, len(sources))
	for _, s := range sources {
		dist[s.r][s.c] = 0
		queue = append(queue, s)
	}
	// Every cell enters the queue at most once, so a slice with a moving head
	// index works as the queue.
	for head := 0; head < len(queue); head++ {
		p := queue[head]
		for _, n := range neighbours(grid, p) {
			if dist[n.r][n.c] == -1 {
				dist[n.r][n.c] = dist[p.r][p.c] + 1
				queue = append(queue, n)
			}
		}
	}
	return dist
}

func ShortestRoute(grid []string) int {
	end := cellsWith(grid, 'E')[0]
	return distancesFrom(grid, cellsWith(grid, 'S'))[end.r][end.c]
}

func CountZones(grid []string) int {
	seen := make([][]bool, len(grid))
	for r, row := range grid {
		seen[r] = make([]bool, len(row))
	}
	zones := 0
	for r, row := range grid {
		for c := range len(row) {
			if row[c] == '#' || seen[r][c] {
				continue
			}
			zones++
			// Flood the zone with an explicit stack. Go's stacks grow, but in
			// most languages recursion this deep overflows.
			seen[r][c] = true
			stack := []cell{{r, c}}
			for len(stack) > 0 {
				p := stack[len(stack)-1]
				stack = stack[:len(stack)-1]
				for _, n := range neighbours(grid, p) {
					if !seen[n.r][n.c] {
						seen[n.r][n.c] = true
						stack = append(stack, n)
					}
				}
			}
		}
	}
	return zones
}

func DistanceToCourier(grid []string) [][]int {
	return distancesFrom(grid, cellsWith(grid, 'C'))
}
