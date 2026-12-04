import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class Main extends Dojo {
    static LogEntry entry(long timestampMs, String message) {
        return new LogEntry(timestampMs, message);
    }

    static Driver driver(String id, int x, int y) {
        return new Driver(id, x, y);
    }

    /** Records each value in turn and returns the median after each one. */
    static List<Double> medians(int... values) {
        var tracker = new LatencyTracker();
        var out = new ArrayList<Double>();
        for (int v : values) {
            tracker.record(v);
            out.add(tracker.median());
        }
        return out;
    }

    public static void main(String[] args) {
        test("merge: no streams", () -> eq(Solution.mergeStreams(List.of()), List.of()));
        test("merge: empty streams are skipped", () -> {
            eq(Solution.mergeStreams(List.of(List.of(), List.of(entry(1, "a")), List.of())), List.of(entry(1, "a")));
            eq(Solution.mergeStreams(List.of(List.of(), List.of())), List.of());
        });
        test("merge: interleaves two streams", () -> {
            var a = List.of(entry(1, "a1"), entry(4, "a2"), entry(9, "a3"));
            var b = List.of(entry(2, "b1"), entry(3, "b2"), entry(10, "b3"));
            eq(Solution.mergeStreams(List.of(a, b)), List.of(
                    entry(1, "a1"), entry(2, "b1"), entry(3, "b2"), entry(4, "a2"), entry(9, "a3"), entry(10, "b3")));
        });
        test("merge: equal timestamps keep stream order", () -> {
            var streams = List.of(
                    List.of(entry(1, "a1"), entry(5, "a2"), entry(5, "a3")),
                    List.of(entry(5, "b1")),
                    List.of(entry(2, "c1"), entry(5, "c2")));
            eq(Solution.mergeStreams(streams), List.of(
                    entry(1, "a1"), entry(2, "c1"), entry(5, "a2"), entry(5, "a3"), entry(5, "b1"), entry(5, "c2")));
        });
        test("merge: 64-bit timestamps", () -> {
            var a = List.of(entry(1_700_000_000_000L, "a1"), entry(1_700_000_000_500L, "a2"));
            var b = List.of(entry(1_699_999_999_999L, "b1"), entry(1_700_000_000_250L, "b2"));
            eq(Solution.mergeStreams(List.of(a, b)), List.of(
                    entry(1_699_999_999_999L, "b1"),
                    entry(1_700_000_000_000L, "a1"),
                    entry(1_700_000_000_250L, "b2"),
                    entry(1_700_000_000_500L, "a2")));
        });
        test("merge: 5,000 streams of 40 entries", () -> {
            List<List<LogEntry>> streams = new ArrayList<>();
            List<LogEntry> expected = new ArrayList<>();
            for (int s = 0; s < 5000; s++) {
                String message = "s" + s;
                List<LogEntry> stream = new ArrayList<>();
                for (int j = 0; j < 40; j++) {
                    stream.add(entry(j * 1000L + (s * 7919L + j * 104_729L) % 1000, message));
                }
                streams.add(stream);
                expected.addAll(stream);
            }
            // List.sort is stable, so sorting all entries in stream order gives the expected merge.
            expected.sort(Comparator.comparingLong(LogEntry::timestampMs));
            List<List<LogEntry>> merged = new ArrayList<>();
            within(1000, "merging 200,000 entries", () -> merged.add(Solution.mergeStreams(streams)));
            List<LogEntry> got = merged.get(0);
            eq("length", got.size(), 200_000);
            for (int i = 0; i < got.size(); i++) {
                if (!got.get(i).equals(expected.get(i))) {
                    eq("entry " + i, got.get(i), expected.get(i));
                }
            }
        });
        test("median: a single value", () -> eq(medians(42), List.of(42.0)));
        test("median: even count averages the middle two", () ->
                eq(medians(1, 2, 10, 4), List.of(1.0, 1.5, 2.0, 3.0)));
        test("median: unsorted input with duplicates", () ->
                eq(medians(7, 3, 3, 9, 1, 3), List.of(7.0, 5.0, 3.0, 5.0, 3.0, 3.0)));
        test("median: falling then rising values", () ->
                eq(medians(5, 4, 3, 2, 1, 6, 7, 8, 9, 10), List.of(5.0, 4.5, 4.0, 3.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5)));
        test("median: large values don't overflow", () -> {
            eq(medians(2_000_000_000, 2_100_000_000, 0), List.of(2_000_000_000.0, 2_050_000_000.0, 2_000_000_000.0));
            eq(medians(0, 0), List.of(0.0, 0.0));
        });
        test("median: 200,000 records with a median after each", () -> {
            var tracker = new LatencyTracker();
            double[] sum = {0};
            within(300, "200,000 records and medians", () -> {
                long state = 1;
                for (int i = 0; i < 200_000; i++) {
                    state = state * 48271 % 2147483647;
                    tracker.record((int) (state % 100_000));
                    sum[0] += tracker.median();
                }
            });
            eq("sum of the medians", sum[0], 10_002_450_897.5);
        });
        test("closest: nearest first", () -> {
            var drivers = List.of(driver("ada", 1, 1), driver("grace", 5, 5), driver("linus", -2, 0), driver("ken", 0, 3));
            eq(Solution.kClosest(drivers, 0, 0, 2), List.of("ada", "linus"));
            eq(Solution.kClosest(drivers, 0, 0, 3), List.of("ada", "linus", "ken"));
        });
        test("closest: ties go to the smaller id", () -> {
            var drivers = List.of(
                    driver("noor", 0, 5),
                    driver("linus", 4, -3),
                    driver("grace", 5, 0),
                    driver("ada", 3, 4),
                    driver("alan", 1, -1));
            eq(Solution.kClosest(drivers, 0, 0, 3), List.of("alan", "ada", "grace"));
            eq(Solution.kClosest(drivers, 0, 0, 5), List.of("alan", "ada", "grace", "linus", "noor"));
        });
        test("closest: k larger than the number of drivers", () ->
                eq(Solution.kClosest(List.of(driver("grace", 2, 2), driver("ada", 1, 0)), 0, 0, 5), List.of("ada", "grace")));
        test("closest: k = 0 and no drivers", () -> {
            eq(Solution.kClosest(List.of(driver("ada", 0, 0)), 0, 0, 0), List.of());
            eq(Solution.kClosest(List.of(), 3, 4, 2), List.of());
        });
        test("closest: pickup point away from the origin", () -> {
            var drivers = List.of(
                    driver("grace", 0, 0),
                    driver("ken", -20, -3),
                    driver("ada", -10, 7),
                    driver("edsger", -5, 7),
                    driver("linus", -12, 10));
            eq(Solution.kClosest(drivers, -10, 7, 4), List.of("ada", "linus", "edsger", "grace"));
        });
        test("closest: distances need 64 bits", () -> {
            var drivers = List.of(
                    driver("ada", 31_000_000, -2_000_000),
                    driver("grace", 1_000_000, 27_000_000),
                    driver("linus", -20_000_000, -20_000_000),
                    driver("ken", 25_000_000, 15_000_000));
            eq(Solution.kClosest(drivers, 1_000_000, -2_000_000, 3), List.of("linus", "grace", "ken"));
        });
        runTests();
    }
}
