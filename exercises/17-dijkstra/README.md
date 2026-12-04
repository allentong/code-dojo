# Cheapest delivery routes

A delivery service pays a toll on every road between its depots. Dispatch wants the cheapest cost from the kitchen to every address, and the route to take.

- Nodes are numbered `0` to `n - 1`. A road `(from, to, cost)` is one-way, from `from` to `to`. Costs are whole numbers, 0 or more.
- Two nodes can be joined by several roads (parallel roads), and a road can start and end at the same node (a self-loop).
- `cheapestFrom(n, roads, start)` returns a list of length `n` holding the cheapest total cost from `start` to each node. It is `0` for `start` itself and `-1` for nodes that no route reaches.
- `cheapestPath(n, roads, start, goal)` returns one cheapest route as the list of nodes it visits, from `start` to `goal`. It is `[start]` when `start == goal`. When no route reaches `goal` it returns nothing: null, None, Nothing, an empty Optional, or nil and false in Go, as the starter shows. When several routes tie, the tests accept any of them.

```
n = 4
roads: (0,1,10) (0,2,1) (2,1,2) (1,3,1) (2,3,7)

cheapestFrom(4, roads, 0)     -> [0, 3, 1, 4]
cheapestFrom(4, roads, 3)     -> [-1, -1, -1, 0]
cheapestPath(4, roads, 0, 3)  -> [0, 2, 1, 3]      1 + 2 + 1 = 4
cheapestPath(4, roads, 3, 0)  -> none
```

The largest test has 100,000 nodes and 400,000 roads. Totals can pass 2^31, so add costs in 64-bit integers. Scanning every node to find the next cheapest one is O(n^2) and won't finish in time. Use a priority queue.
