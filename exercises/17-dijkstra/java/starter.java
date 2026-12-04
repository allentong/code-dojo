import java.util.List;
import java.util.Optional;

/** A one-way road. Costs are never negative. The tests use this record, keep it. */
record Road(int from, int to, long cost) {}

final class Solution {
    /** The cheapest total cost from start to every node 0..n-1: 0 for start, -1 for nodes no route reaches. */
    static long[] cheapestFrom(int n, List<Road> roads, int start) {
        throw new UnsupportedOperationException("TODO: implement cheapestFrom");
    }

    /**
     * One cheapest route from start to goal as the nodes it visits (just [start]
     * when they are equal), or Optional.empty() when no route reaches goal.
     */
    static Optional<List<Integer>> cheapestPath(int n, List<Road> roads, int start, int goal) {
        throw new UnsupportedOperationException("TODO: implement cheapestPath");
    }
}
