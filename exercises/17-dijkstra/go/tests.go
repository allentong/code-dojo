package main

func main() {
	// checkPath fails unless path goes from start to goal along existing roads
	// and its total, taking the cheapest road for each step, is expected. Any
	// cheapest route passes.
	checkPath := func(roads []Road, path []int, ok bool, start, goal int, expected int64) {
		Check(ok, "expected a route from %d to %d, got none", start, goal)
		Check(len(path) > 0, "the route is empty")
		EqualMsg("first node", path[0], start)
		EqualMsg("last node", path[len(path)-1], goal)
		cheapestRoad := map[[2]int]int64{}
		for _, r := range roads {
			key := [2]int{r.From, r.To}
			if best, seen := cheapestRoad[key]; !seen || r.Cost < best {
				cheapestRoad[key] = r.Cost
			}
		}
		var total int64
		for i := 1; i < len(path); i++ {
			cost, found := cheapestRoad[[2]int{path[i-1], path[i]}]
			Check(found, "step %d goes from %d to %d, but there is no such road", i, path[i-1], path[i])
			total += cost
		}
		EqualMsg("route cost", total, expected)
	}
	// noPath fails unless CheapestPath reports that there is no route.
	noPath := func(label string, path []int, ok bool) {
		Check(!ok && path == nil, "%s: expected nil and false, got %v and %v", label, path, ok)
	}

	example := []Road{{0, 1, 10}, {0, 2, 1}, {2, 1, 2}, {1, 3, 1}, {2, 3, 7}}
	city := []Road{
		{0, 1, 7}, {0, 2, 9}, {0, 5, 14}, {1, 2, 10}, {1, 3, 15}, {2, 3, 11},
		{2, 5, 2}, {3, 4, 6}, {5, 4, 9}, {4, 6, 1}, {6, 3, 1},
	}

	const bigN = 100_000
	// bigCity is a ring road with cheap tolls through every node, listed
	// backwards, plus expressways between random nodes with expensive tolls.
	// The numbers come from a seeded generator, so every language builds the
	// same map.
	bigCity := func() []Road {
		state := int64(1)
		next := func() int64 {
			state = state * 48271 % 2147483647
			return state
		}
		roads := make([]Road, 0, 400_000)
		for i := bigN - 1; i >= 0; i-- {
			roads = append(roads, Road{i, (i + 1) % bigN, next() % 10})
		}
		for len(roads) < 400_000 {
			from := int(next() % bigN)
			to := int(next() % bigN)
			cost := 100_000 + next()%900_000
			roads = append(roads, Road{from, to, cost})
		}
		return roads
	}

	Test("a single node", func() {
		Equal(CheapestFrom(1, nil, 0), []int64{0})
		path, ok := CheapestPath(1, nil, 0, 0)
		Equal(ok, true)
		Equal(path, []int{0})
	})
	Test("unreachable nodes are -1", func() {
		Equal(CheapestFrom(4, []Road{{0, 1, 5}}, 0), []int64{0, 5, -1, -1})
	})
	Test("roads are one-way", func() {
		EqualMsg("from 0", CheapestFrom(2, []Road{{1, 0, 3}}, 0), []int64{0, -1})
		EqualMsg("from 1", CheapestFrom(2, []Road{{1, 0, 3}}, 1), []int64{3, 0})
	})
	Test("a route with more stops can be cheaper", func() {
		EqualMsg("from 0", CheapestFrom(4, example, 0), []int64{0, 3, 1, 4})
		EqualMsg("from 3", CheapestFrom(4, example, 3), []int64{-1, -1, -1, 0})
	})
	Test("parallel roads: the cheapest one counts", func() {
		roads := []Road{{0, 1, 7}, {0, 1, 2}, {0, 1, 5}, {1, 2, 4}, {1, 2, 1}}
		Equal(CheapestFrom(3, roads, 0), []int64{0, 2, 3})
	})
	Test("self-loops and free roads", func() {
		roads := []Road{{0, 0, 0}, {0, 1, 0}, {1, 1, 4}, {1, 0, 0}, {1, 2, 0}, {2, 2, 9}}
		Equal(CheapestFrom(3, roads, 0), []int64{0, 0, 0})
	})
	Test("start in the middle", func() {
		ring := []Road{{0, 1, 1}, {1, 2, 1}, {2, 3, 1}, {3, 4, 1}, {4, 0, 1}}
		Equal(CheapestFrom(5, ring, 2), []int64{3, 4, 0, 1, 2})
	})
	Test("a small city", func() {
		Equal(CheapestFrom(7, city, 0), []int64{0, 7, 9, 20, 20, 11, 21})
	})
	Test("totals above 2^31 need 64-bit integers", func() {
		roads := []Road{
			{0, 1, 1_000_000_000}, {1, 2, 1_000_000_000}, {2, 3, 1_000_000_000},
			{3, 4, 1_000_000_000}, {0, 4, 5_000_000_000},
		}
		Equal(CheapestFrom(5, roads, 0), []int64{0, 1_000_000_000, 2_000_000_000, 3_000_000_000, 4_000_000_000})
		path, ok := CheapestPath(5, roads, 0, 4)
		checkPath(roads, path, ok, 0, 4, 4_000_000_000)
	})
	Test("path from a node to itself", func() {
		path, ok := CheapestPath(3, []Road{{0, 1, 1}, {1, 0, 1}, {1, 1, 0}}, 1, 1)
		Equal(ok, true)
		Equal(path, []int{1})
	})
	Test("no path to an unreachable node", func() {
		path, ok := CheapestPath(3, []Road{{0, 1, 1}}, 0, 2)
		noPath("no road reaches 2", path, ok)
		path, ok = CheapestPath(2, []Road{{1, 0, 1}}, 0, 1)
		noPath("the only road goes the other way", path, ok)
		path, ok = CheapestPath(4, example, 3, 0)
		noPath("3 has no outgoing roads", path, ok)
	})
	Test("path follows the cheapest route", func() {
		path, ok := CheapestPath(4, example, 0, 3)
		checkPath(example, path, ok, 0, 3, 4)
		path, ok = CheapestPath(7, city, 0, 6)
		checkPath(city, path, ok, 0, 6, 21)
		path, ok = CheapestPath(7, city, 0, 3)
		checkPath(city, path, ok, 0, 3, 20)
	})
	Test("path uses the cheapest parallel road", func() {
		roads := []Road{{0, 1, 9}, {0, 1, 1}, {1, 2, 1}, {0, 2, 5}}
		path, ok := CheapestPath(3, roads, 0, 2)
		checkPath(roads, path, ok, 0, 2, 2)
	})
	Test("any cheapest path is accepted when routes tie", func() {
		diamond := []Road{{0, 1, 1}, {0, 2, 1}, {1, 3, 1}, {2, 3, 1}}
		path, ok := CheapestPath(4, diamond, 0, 3)
		checkPath(diamond, path, ok, 0, 3, 2)
	})
	Test("path through free roads and loops", func() {
		roads := []Road{{0, 1, 0}, {1, 0, 0}, {1, 1, 0}, {1, 2, 0}, {2, 1, 0}, {2, 3, 3}, {0, 3, 4}}
		path, ok := CheapestPath(4, roads, 0, 3)
		checkPath(roads, path, ok, 0, 3, 3)
		path, ok = CheapestPath(4, roads, 2, 0)
		checkPath(roads, path, ok, 2, 0, 0)
	})
	Test("100,000 nodes and 400,000 roads", func() {
		roads := bigCity()
		var cost []int64
		Within(3000, "CheapestFrom on 100,000 nodes", func() { cost = CheapestFrom(bigN, roads, 0) })
		EqualMsg("length", len(cost), bigN)
		var unreachable int
		var sum, largest int64
		for _, c := range cost {
			if c == -1 {
				unreachable++
			}
			sum += c
			largest = max(largest, c)
		}
		EqualMsg("unreachable nodes", unreachable, 0)
		EqualMsg("sum of costs", sum, 9_943_492_345)
		EqualMsg("largest cost", largest, 126_878)
		EqualMsg("cost to node 48853", cost[48_853], 126_878)
	})
	Test("cheapest path across the large map", func() {
		roads := bigCity()
		var path []int
		var ok bool
		Within(3000, "CheapestPath on 100,000 nodes", func() { path, ok = CheapestPath(bigN, roads, 0, 48_853) })
		checkPath(roads, path, ok, 0, 48_853, 126_878)
	})
	RunTests()
}
