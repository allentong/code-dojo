import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

record Sample(long ts, List<String> stack) {}

enum Kind { START, END }

record Event(Kind kind, long ts, String name) {}

final class Solution {
    static List<Event> toEvents(List<Sample> samples) {
        List<Event> events = new ArrayList<>();
        List<String> open = List.of();
        for (Sample sample : samples) {
            switchStack(events, open, sample.stack(), sample.ts());
            open = sample.stack();
        }
        if (!samples.isEmpty()) {
            switchStack(events, open, List.of(), samples.get(samples.size() - 1).ts());
        }
        return events;
    }

    /** Appends the events that turn the from stack into the to stack. */
    private static void switchStack(List<Event> events, List<String> from, List<String> to, long ts) {
        int common = 0;
        while (common < from.size() && common < to.size() && from.get(common).equals(to.get(common))) {
            common++;
        }
        for (int i = from.size() - 1; i >= common; i--) {
            events.add(new Event(Kind.END, ts, from.get(i)));
        }
        for (int i = common; i < to.size(); i++) {
            events.add(new Event(Kind.START, ts, to.get(i)));
        }
    }

    static List<String> folded(List<Sample> samples) {
        // String.compareTo compares character codes, so the TreeMap is already in the right order.
        Map<String, Integer> counts = new TreeMap<>();
        for (Sample sample : samples) {
            if (!sample.stack().isEmpty()) {
                counts.merge(String.join(";", sample.stack()), 1, Integer::sum);
            }
        }
        List<String> lines = new ArrayList<>();
        counts.forEach((stack, n) -> lines.add(stack + " " + n));
        return lines;
    }

    static List<String> hottest(List<Sample> samples, int k) {
        Map<String, Long> selfTime = new HashMap<>();
        for (int i = 0; i + 1 < samples.size(); i++) {
            List<String> stack = samples.get(i).stack();
            if (!stack.isEmpty()) {
                long duration = samples.get(i + 1).ts() - samples.get(i).ts();
                selfTime.merge(stack.get(stack.size() - 1), duration, Long::sum);
            }
        }
        return selfTime.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed()
                        .thenComparing(Map.Entry.comparingByKey()))
                .limit(k)
                .map(e -> e.getKey() + " " + e.getValue())
                .toList();
    }
}
