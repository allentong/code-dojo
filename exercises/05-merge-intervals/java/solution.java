import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

record Interval(int start, int end) {}

final class Solution {
    static List<Interval> merge(List<Interval> intervals) {
        List<Interval> sorted = intervals.stream()
                .sorted(Comparator.comparingInt(Interval::start))
                .toList();
        List<Interval> merged = new ArrayList<>();
        for (Interval next : sorted) {
            if (!merged.isEmpty() && next.start() <= merged.getLast().end()) {
                Interval last = merged.removeLast();
                merged.add(new Interval(last.start(), Math.max(last.end(), next.end())));
            } else {
                merged.add(next);
            }
        }
        return merged;
    }
}
