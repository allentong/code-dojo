package main

import "strings"

// cityGrid builds a seeded 600 x 600 city: about 25% walls and 0.5% couriers,
// S in the top-left corner and E in the bottom-right corner.
func cityGrid() []string {
	const n = 600
	state := 7
	rows := make([]string, n)
	for r := range n {
		row := make([]byte, n)
		for c := range n {
			state = state * 48271 % 2147483647
			switch v := state % 1000; {
			case v < 250:
				row[c] = '#'
			case v < 255:
				row[c] = 'C'
			default:
				row[c] = '.'
			}
		}
		rows[r] = string(row)
	}
	rows[0] = "S" + rows[0][1:]
	rows[n-1] = rows[n-1][:n-1] + "E"
	return rows
}

func main() {
	city := cityGrid()

	Test("route: start next to end", func() {
		Equal(ShortestRoute([]string{"SE"}), 1)
		Equal(ShortestRoute([]string{"E", "S"}), 1)
	})
	Test("route: around the walls", func() {
		Equal(ShortestRoute([]string{"S.#.", ".##.", "...E"}), 5)
	})
	Test("route: shortest of several paths", func() {
		Equal(ShortestRoute([]string{"S...#", ".##.#", ".#...", ".#.#.", "...#E"}), 8)
	})
	Test("route: walled off", func() {
		Equal(ShortestRoute([]string{"S#E"}), -1)
		Equal(ShortestRoute([]string{"S.", "##", ".E"}), -1)
	})
	Test("route: every non-wall character is walkable", func() {
		Equal(ShortestRoute([]string{"S.C.x", "####.", "E...."}), 10)
	})
	Test("route: single column", func() {
		Equal(ShortestRoute([]string{"S", ".", ".", "E"}), 3)
	})
	Test("zones: no rows or no walkable cells", func() {
		Equal(CountZones(nil), 0)
		Equal(CountZones([]string{"##", "##"}), 0)
	})
	Test("zones: separate regions", func() {
		Equal(CountZones([]string{"..#..", "..#..", "#####", ".#.#."}), 5)
	})
	Test("zones: diagonal neighbours are not connected", func() {
		Equal(CountZones([]string{".#", "#."}), 2)
		Equal(CountZones([]string{".#.#", "#.#.", ".#.#", "#.#."}), 8)
	})
	Test("zones: a winding region is one zone", func() {
		Equal(CountZones([]string{".......", "######.", ".....#.", ".###.#.", ".#...#.", ".#####.", "......."}), 1)
	})
	Test("zones: 600 x 600 open grid is one zone", func() {
		open := make([]string, 600)
		for r := range open {
			open[r] = strings.Repeat(".", 600)
		}
		zones := 0
		Within(1000, "600 x 600 open grid", func() { zones = CountZones(open) })
		Equal(zones, 1)
	})
	Test("couriers: one courier in an open grid", func() {
		Equal(DistanceToCourier([]string{"...", ".C.", "..."}), [][]int{{2, 1, 2}, {1, 0, 1}, {2, 1, 2}})
	})
	Test("couriers: nearest of two, walls are -1", func() {
		Equal(DistanceToCourier([]string{"C..#", ".#..", "...C"}), [][]int{{0, 1, 2, -1}, {1, -1, 2, 1}, {2, 2, 1, 0}})
	})
	Test("couriers: cells no courier can reach are -1", func() {
		Equal(DistanceToCourier([]string{"C.#..", "..#.."}), [][]int{{0, 1, -1, -1, -1}, {1, 2, -1, -1, -1}})
	})
	Test("couriers: no couriers", func() {
		Equal(DistanceToCourier([]string{"S.", ".E"}), [][]int{{-1, -1}, {-1, -1}})
		Equal(DistanceToCourier(nil), [][]int{})
	})
	Test("large: route across a 600 x 600 grid with walls", func() {
		route := 0
		Within(1000, "route on a 600 x 600 grid", func() { route = ShortestRoute(city) })
		Equal(route, 1198)
	})
	Test("large: zones in a 600 x 600 grid with walls", func() {
		zones := 0
		Within(1000, "zones on a 600 x 600 grid", func() { zones = CountZones(city) })
		Equal(zones, 1236)
	})
	Test("large: courier distances on a 600 x 600 grid with walls", func() {
		var dist [][]int
		Within(1000, "courier distances on a 600 x 600 grid", func() { dist = DistanceToCourier(city) })
		EqualMsg("rows", len(dist), 600)
		sum, unreachable, farthest := 0, 0, 0
		for _, row := range dist {
			EqualMsg("columns", len(row), 600)
			for _, d := range row {
				if d < 0 {
					unreachable++
				} else {
					sum += d
				}
				farthest = max(farthest, d)
			}
		}
		EqualMsg("sum of the distances", sum, 2_859_576)
		EqualMsg("cells with -1", unreachable, 91_812)
		EqualMsg("largest distance", farthest, 38)
	})
	RunTests()
}
