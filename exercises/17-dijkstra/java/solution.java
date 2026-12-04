import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.PriorityQueue;

/** A one-way road. Costs are never negative. */
record Road(int from, int to, long cost) {}

final class Solution {
    static long[] cheapestFrom(int n, List<Road> roads, int start) {
        return dijkstra(n, roads, start).cost();
    }

    static Optional<List<Integer>> cheapestPath(int n, List<Road> roads, int start, int goal) {
        Routes routes = dijkstra(n, roads, start);
        if (routes.cost()[goal] == -1) {
            return Optional.empty();
        }
        List<Integer> path = new ArrayList<>();
        for (int node = goal; node != start; node = routes.prev()[node]) {
            path.add(node);
        }
        path.add(start);
        Collections.reverse(path);
        return Optional.of(path);
    }

    /** cost[v] is the cheapest total from start to v (-1 if unreachable); prev[v] is the node before v on one cheapest route. */
    private record Routes(long[] cost, int[] prev) {}

    private record Entry(long cost, int node) {}

    private static Routes dijkstra(int n, List<Road> roads, int start) {
        List<List<Road>> outgoing = new ArrayList<>(n);
        for (int i = 0; i < n; i++) {
            outgoing.add(new ArrayList<>());
        }
        for (Road road : roads) {
            outgoing.get(road.from()).add(road);
        }

        long[] cost = new long[n];
        Arrays.fill(cost, -1);
        int[] prev = new int[n];
        cost[start] = 0;
        var queue = new PriorityQueue<Entry>(Comparator.comparingLong(Entry::cost));
        queue.add(new Entry(0, start));
        while (!queue.isEmpty()) {
            Entry cur = queue.poll();
            // A node can sit in the queue several times; only its cheapest entry counts.
            if (cur.cost() > cost[cur.node()]) {
                continue;
            }
            for (Road road : outgoing.get(cur.node())) {
                long candidate = cur.cost() + road.cost();
                if (cost[road.to()] == -1 || candidate < cost[road.to()]) {
                    cost[road.to()] = candidate;
                    prev[road.to()] = cur.node();
                    queue.add(new Entry(candidate, road.to()));
                }
            }
        }
        return new Routes(cost, prev);
    }
}
