import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.PriorityQueue;

/** One log line: when it happened (milliseconds since the epoch) and its text. */
record LogEntry(long timestampMs, String message) {}

record Driver(String id, int x, int y) {}

/**
 * lower holds the smaller half of the values with its largest on top, upper the
 * larger half with its smallest on top. lower has as many values as upper, or
 * one more, so the median is always at the top.
 */
final class LatencyTracker {
    private final PriorityQueue<Integer> lower = new PriorityQueue<>(Comparator.reverseOrder());
    private final PriorityQueue<Integer> upper = new PriorityQueue<>();

    LatencyTracker() {}

    void record(int ms) {
        if (lower.isEmpty() || ms <= lower.peek()) {
            lower.add(ms);
        } else {
            upper.add(ms);
        }
        if (lower.size() > upper.size() + 1) {
            upper.add(lower.poll());
        } else if (upper.size() > lower.size()) {
            lower.add(upper.poll());
        }
    }

    double median() {
        if (lower.size() > upper.size()) {
            return lower.peek();
        }
        // Two ints near the limit would overflow if added as ints.
        return ((long) lower.peek() + upper.peek()) / 2.0;
    }
}

final class Solution {
    private record Cursor(long timestampMs, int stream, int pos) {}

    static List<LogEntry> mergeStreams(List<List<LogEntry>> streams) {
        // Equal timestamps go to the lower stream index.
        var heads = new PriorityQueue<Cursor>(
                Comparator.comparingLong(Cursor::timestampMs).thenComparingInt(Cursor::stream));
        int total = 0;
        for (int s = 0; s < streams.size(); s++) {
            List<LogEntry> stream = streams.get(s);
            total += stream.size();
            if (!stream.isEmpty()) {
                heads.add(new Cursor(stream.get(0).timestampMs(), s, 0));
            }
        }

        List<LogEntry> merged = new ArrayList<>(total);
        while (!heads.isEmpty()) {
            Cursor c = heads.poll();
            List<LogEntry> stream = streams.get(c.stream());
            merged.add(stream.get(c.pos()));
            int next = c.pos() + 1;
            if (next < stream.size()) {
                heads.add(new Cursor(stream.get(next).timestampMs(), c.stream(), next));
            }
        }
        return merged;
    }

    private record Ranked(long distance, String id) {}

    static List<String> kClosest(List<Driver> drivers, int x, int y, int k) {
        Comparator<Ranked> nearer = Comparator.comparingLong(Ranked::distance).thenComparing(Ranked::id);
        // A max-heap of the best k so far: the head is the worst of them, the one to drop.
        var best = new PriorityQueue<Ranked>(nearer.reversed());
        for (Driver d : drivers) {
            long dx = (long) d.x() - x;
            long dy = (long) d.y() - y;
            best.add(new Ranked(dx * dx + dy * dy, d.id()));
            if (best.size() > k) {
                best.poll();
            }
        }
        return best.stream().sorted(nearer).map(Ranked::id).toList();
    }
}
