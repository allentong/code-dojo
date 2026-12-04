import java.util.List;

/** One profiler sample: the call stack at time ts, outermost frame first. */
record Sample(long ts, List<String> stack) {}

enum Kind { START, END }

/** A function frame starting or ending at time ts. */
record Event(Kind kind, long ts, String name) {}

final class Solution {
    /** Level 1: start and end events from consecutive stacks. */
    static List<Event> toEvents(List<Sample> samples) {
        throw new UnsupportedOperationException("TODO: implement toEvents");
    }

    /** Level 2: "main;a;b 3" lines, one per distinct non-empty stack, sorted by stack text. */
    static List<String> folded(List<Sample> samples) {
        throw new UnsupportedOperationException("TODO: implement folded");
    }

    /** Level 3: "name total" lines by self time, largest first, ties by name, at most k. */
    static List<String> hottest(List<Sample> samples, int k) {
        throw new UnsupportedOperationException("TODO: implement hottest");
    }
}
