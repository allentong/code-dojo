import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.LongSupplier;

public class Main extends Dojo {
    static Road road(int from, int to, long cost) {
        return new Road(from, to, cost);
    }

    /**
     * Fails unless path goes from start to goal along existing roads and its
     * total, taking the cheapest road for each step, is expected. Any cheapest
     * route passes.
     */
    static void checkPath(List<Road> roads, Optional<List<Integer>> path, int start, int goal, long expected) {
        check(path.isPresent(), "expected a route from " + start + " to " + goal + ", got Optional.empty");
        List<Integer> route = path.get();
        check(!route.isEmpty(), "the route is empty");
        eq("first node", route.get(0), start);
        eq("last node", route.get(route.size() - 1), goal);
        Map<List<Integer>, Long> cheapestRoad = new HashMap<>();
        for (Road r : roads) {
            cheapestRoad.merge(List.of(r.from(), r.to()), r.cost(), Math::min);
        }
        long total = 0;
        for (int i = 1; i < route.size(); i++) {
            Long cost = cheapestRoad.get(List.of(route.get(i - 1), route.get(i)));
            check(cost != null, "step " + i + " goes from " + route.get(i - 1) + " to " + route.get(i)
                    + ", but there is no such road");
            total += cost;
        }
        eq("route cost", total, expected);
    }

    static final List<Road> EXAMPLE =
            List.of(road(0, 1, 10), road(0, 2, 1), road(2, 1, 2), road(1, 3, 1), road(2, 3, 7));

    static final List<Road> CITY = List.of(
            road(0, 1, 7), road(0, 2, 9), road(0, 5, 14), road(1, 2, 10), road(1, 3, 15), road(2, 3, 11),
            road(2, 5, 2), road(3, 4, 6), road(5, 4, 9), road(4, 6, 1), road(6, 3, 1));

    static final int BIG_N = 100_000;

    /**
     * A ring road with cheap tolls through every node, listed backwards, plus
     * expressways between random nodes with expensive tolls. The numbers come
     * from a seeded generator, so every language builds the same map.
     */
    static List<Road> bigCity() {
        long[] state = {1};
        LongSupplier next = () -> state[0] = state[0] * 48271 % 2147483647;
        List<Road> roads = new ArrayList<>(400_000);
        for (int i = BIG_N - 1; i >= 0; i--) {
            roads.add(road(i, (i + 1) % BIG_N, next.getAsLong() % 10));
        }
        while (roads.size() < 400_000) {
            int from = (int) (next.getAsLong() % BIG_N);
            int to = (int) (next.getAsLong() % BIG_N);
            long cost = 100_000 + next.getAsLong() % 900_000;
            roads.add(road(from, to, cost));
        }
        return roads;
    }

    public static void main(String[] args) {
        test("a single node", () -> {
            eq(Solution.cheapestFrom(1, List.of(), 0), new long[] {0});
            eq(Solution.cheapestPath(1, List.of(), 0, 0), Optional.of(List.of(0)));
        });
        test("unreachable nodes are -1", () ->
                eq(Solution.cheapestFrom(4, List.of(road(0, 1, 5)), 0), new long[] {0, 5, -1, -1}));
        test("roads are one-way", () -> {
            eq("from 0", Solution.cheapestFrom(2, List.of(road(1, 0, 3)), 0), new long[] {0, -1});
            eq("from 1", Solution.cheapestFrom(2, List.of(road(1, 0, 3)), 1), new long[] {3, 0});
        });
        test("a route with more stops can be cheaper", () -> {
            eq("from 0", Solution.cheapestFrom(4, EXAMPLE, 0), new long[] {0, 3, 1, 4});
            eq("from 3", Solution.cheapestFrom(4, EXAMPLE, 3), new long[] {-1, -1, -1, 0});
        });
        test("parallel roads: the cheapest one counts", () -> {
            var roads = List.of(road(0, 1, 7), road(0, 1, 2), road(0, 1, 5), road(1, 2, 4), road(1, 2, 1));
            eq(Solution.cheapestFrom(3, roads, 0), new long[] {0, 2, 3});
        });
        test("self-loops and free roads", () -> {
            var roads = List.of(road(0, 0, 0), road(0, 1, 0), road(1, 1, 4), road(1, 0, 0), road(1, 2, 0), road(2, 2, 9));
            eq(Solution.cheapestFrom(3, roads, 0), new long[] {0, 0, 0});
        });
        test("start in the middle", () -> {
            var ring = List.of(road(0, 1, 1), road(1, 2, 1), road(2, 3, 1), road(3, 4, 1), road(4, 0, 1));
            eq(Solution.cheapestFrom(5, ring, 2), new long[] {3, 4, 0, 1, 2});
        });
        test("a small city", () -> eq(Solution.cheapestFrom(7, CITY, 0), new long[] {0, 7, 9, 20, 20, 11, 21}));
        test("totals above 2^31 need 64-bit integers", () -> {
            var roads = List.of(
                    road(0, 1, 1_000_000_000), road(1, 2, 1_000_000_000), road(2, 3, 1_000_000_000),
                    road(3, 4, 1_000_000_000), road(0, 4, 5_000_000_000L));
            eq(Solution.cheapestFrom(5, roads, 0),
                    new long[] {0, 1_000_000_000, 2_000_000_000, 3_000_000_000L, 4_000_000_000L});
            checkPath(roads, Solution.cheapestPath(5, roads, 0, 4), 0, 4, 4_000_000_000L);
        });
        test("path from a node to itself", () ->
                eq(Solution.cheapestPath(3, List.of(road(0, 1, 1), road(1, 0, 1), road(1, 1, 0)), 1, 1),
                        Optional.of(List.of(1))));
        test("no path to an unreachable node", () -> {
            eq("no road reaches 2", Solution.cheapestPath(3, List.of(road(0, 1, 1)), 0, 2), Optional.empty());
            eq("the only road goes the other way",
                    Solution.cheapestPath(2, List.of(road(1, 0, 1)), 0, 1), Optional.empty());
            eq("3 has no outgoing roads", Solution.cheapestPath(4, EXAMPLE, 3, 0), Optional.empty());
        });
        test("path follows the cheapest route", () -> {
            checkPath(EXAMPLE, Solution.cheapestPath(4, EXAMPLE, 0, 3), 0, 3, 4);
            checkPath(CITY, Solution.cheapestPath(7, CITY, 0, 6), 0, 6, 21);
            checkPath(CITY, Solution.cheapestPath(7, CITY, 0, 3), 0, 3, 20);
        });
        test("path uses the cheapest parallel road", () -> {
            var roads = List.of(road(0, 1, 9), road(0, 1, 1), road(1, 2, 1), road(0, 2, 5));
            checkPath(roads, Solution.cheapestPath(3, roads, 0, 2), 0, 2, 2);
        });
        test("any cheapest path is accepted when routes tie", () -> {
            var diamond = List.of(road(0, 1, 1), road(0, 2, 1), road(1, 3, 1), road(2, 3, 1));
            checkPath(diamond, Solution.cheapestPath(4, diamond, 0, 3), 0, 3, 2);
        });
        test("path through free roads and loops", () -> {
            var roads = List.of(road(0, 1, 0), road(1, 0, 0), road(1, 1, 0), road(1, 2, 0), road(2, 1, 0),
                    road(2, 3, 3), road(0, 3, 4));
            checkPath(roads, Solution.cheapestPath(4, roads, 0, 3), 0, 3, 3);
            checkPath(roads, Solution.cheapestPath(4, roads, 2, 0), 2, 0, 0);
        });
        test("100,000 nodes and 400,000 roads", () -> {
            var roads = bigCity();
            long[][] cost = new long[1][];
            within(3000, "cheapestFrom on 100,000 nodes", () -> cost[0] = Solution.cheapestFrom(BIG_N, roads, 0));
            eq("length", cost[0].length, BIG_N);
            eq("unreachable nodes", Arrays.stream(cost[0]).filter(c -> c == -1).count(), 0L);
            eq("sum of costs", Arrays.stream(cost[0]).sum(), 9_943_492_345L);
            eq("largest cost", Arrays.stream(cost[0]).max().orElse(-1), 126_878L);
            eq("cost to node 48853", cost[0][48_853], 126_878L);
        });
        test("cheapest path across the large map", () -> {
            var roads = bigCity();
            List<Optional<List<Integer>>> path = new ArrayList<>();
            within(3000, "cheapestPath on 100,000 nodes", () -> path.add(Solution.cheapestPath(BIG_N, roads, 0, 48_853)));
            checkPath(roads, path.get(0), 0, 48_853, 126_878);
        });
        runTests();
    }
}
