import java.util.List;

/** One log line: when it happened (milliseconds since the epoch) and its text. */
record LogEntry(long timestampMs, String message) {}

record Driver(String id, int x, int y) {}

/** Records latencies and reports the median of everything recorded so far. */
final class LatencyTracker {
    // TODO: add your fields

    LatencyTracker() {
        throw new UnsupportedOperationException("TODO: implement LatencyTracker");
    }

    void record(int ms) {
        throw new UnsupportedOperationException("TODO: implement record");
    }

    /**
     * The middle value, or the average of the two middle values when the count
     * is even. Only called after at least one record.
     */
    double median() {
        throw new UnsupportedOperationException("TODO: implement median");
    }
}

final class Solution {
    /**
     * Merges streams that are each sorted by timestamp into one sorted list.
     * Equal timestamps: lower stream index first, then original order.
     */
    static List<LogEntry> mergeStreams(List<List<LogEntry>> streams) {
        throw new UnsupportedOperationException("TODO: implement mergeStreams");
    }

    /** The ids of the k drivers nearest to (x, y), nearest first, ties by id. */
    static List<String> kClosest(List<Driver> drivers, int x, int y, int k) {
        throw new UnsupportedOperationException("TODO: implement kClosest");
    }
}
