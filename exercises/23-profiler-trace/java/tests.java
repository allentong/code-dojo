import java.util.ArrayList;
import java.util.List;

public class Main extends Dojo {
    static Sample s(long ts, String... stack) {
        return new Sample(ts, List.of(stack));
    }

    static Event start(long ts, String name) {
        return new Event(Kind.START, ts, name);
    }

    static Event end(long ts, String name) {
        return new Event(Kind.END, ts, name);
    }

    static long state;

    static long next() {
        state = state * 48271 % 2147483647;
        return state;
    }

    /** A random walk over call stacks: each sample pops 0 to 2 frames and pushes 0 to 2. */
    static List<Sample> bigProfile(int n) {
        state = 1;
        List<String> stack = new ArrayList<>(List.of("main"));
        List<Sample> samples = new ArrayList<>(n);
        long ts = 0;
        for (int i = 0; i < n; i++) {
            for (long pops = next() % 3; pops > 0 && stack.size() > 1; pops--) {
                stack.remove(stack.size() - 1);
            }
            for (long pushes = next() % 3; pushes > 0 && stack.size() < 12; pushes--) {
                stack.add("fn" + next() % 50);
            }
            ts += 1 + next() % 20;
            samples.add(new Sample(ts, List.copyOf(stack)));
        }
        return samples;
    }

    public static void main(String[] args) {
        test("L1 no samples give no events", () -> eq(Solution.toEvents(List.of()), List.of()));
        test("L1 one sample starts and ends its frames", () -> eq(
                Solution.toEvents(List.of(s(5, "main", "a"))),
                List.of(start(5, "main"), start(5, "a"), end(5, "a"), end(5, "main"))));
        test("L1 a deeper call starts only the new frame", () -> eq(
                Solution.toEvents(List.of(s(0, "main"), s(5, "main", "a"), s(9, "main"))),
                List.of(start(0, "main"), start(5, "a"), end(9, "a"), end(9, "main"))));
        test("L1 a sibling call ends one frame and starts the other", () -> eq(
                Solution.toEvents(List.of(s(0, "main", "a"), s(4, "main", "b"))),
                List.of(start(0, "main"), start(0, "a"), end(4, "a"), start(4, "b"), end(4, "b"), end(4, "main"))));
        test("L1 ends go innermost first, starts outermost first", () -> eq(
                Solution.toEvents(List.of(s(1, "main", "a", "b", "c"), s(2, "main", "x", "y"))),
                List.of(start(1, "main"), start(1, "a"), start(1, "b"), start(1, "c"),
                        end(2, "c"), end(2, "b"), end(2, "a"), start(2, "x"), start(2, "y"),
                        end(2, "y"), end(2, "x"), end(2, "main"))));
        test("L1 matching stops at the first different frame", () -> eq(
                Solution.toEvents(List.of(s(0, "main", "a", "c"), s(3, "main", "b", "c"))),
                List.of(start(0, "main"), start(0, "a"), start(0, "c"),
                        end(3, "c"), end(3, "a"), start(3, "b"), start(3, "c"),
                        end(3, "c"), end(3, "b"), end(3, "main"))));
        test("L1 the same name at another depth is a new frame", () -> eq(
                Solution.toEvents(List.of(s(0, "main", "a"), s(1, "a"))),
                List.of(start(0, "main"), start(0, "a"), end(1, "a"), end(1, "main"), start(1, "a"), end(1, "a"))));
        test("L1 recursion makes separate frames", () -> eq(
                Solution.toEvents(List.of(s(0, "main", "f"), s(2, "main", "f", "f"), s(4, "main", "f", "f", "f"),
                        s(6, "main", "f"))),
                List.of(start(0, "main"), start(0, "f"), start(2, "f"), start(4, "f"),
                        end(6, "f"), end(6, "f"), end(6, "f"), end(6, "main"))));
        test("L1 an empty stack ends every frame", () -> eq(
                Solution.toEvents(List.of(s(0, "main", "a"), s(3), s(7, "main"))),
                List.of(start(0, "main"), start(0, "a"), end(3, "a"), end(3, "main"), start(7, "main"), end(7, "main"))));
        test("L1 an unchanged stack adds no events", () -> eq(
                Solution.toEvents(List.of(s(0, "main"), s(1, "main"), s(2, "main"))),
                List.of(start(0, "main"), end(2, "main"))));
        test("L1 a profile that ends idle has nothing left to end", () -> eq(
                Solution.toEvents(List.of(s(0, "main"), s(5))),
                List.of(start(0, "main"), end(5, "main"))));

        test("L2 no samples give no lines", () -> eq(Solution.folded(List.of()), List.of()));
        test("L2 counts samples with exactly the same stack", () -> eq(
                Solution.folded(List.of(s(0, "main", "a"), s(1, "main"), s(2, "main", "a"), s(3, "main", "a", "b"))),
                List.of("main 1", "main;a 2", "main;a;b 1")));
        test("L2 lines are sorted by stack text", () -> eq(
                Solution.folded(List.of(s(0, "main", "parse"), s(1, "main", "eval"), s(2, "main"),
                        s(3, "main", "eval", "add"))),
                List.of("main 1", "main;eval 1", "main;eval;add 1", "main;parse 1")));
        test("L2 sorting uses character codes", () -> eq(
                Solution.folded(List.of(s(0, "main", "zip"), s(1, "main", "Zip"), s(2, "main", "_init"))),
                List.of("main;Zip 1", "main;_init 1", "main;zip 1")));
        test("L2 empty stacks are left out", () -> {
            eq(Solution.folded(List.of(s(0), s(1, "main"), s(2))), List.of("main 1"));
            eq(Solution.folded(List.of(s(0), s(1))), List.of());
        });
        test("L2 the order of frames matters", () -> eq(
                Solution.folded(List.of(s(0, "main", "a", "b"), s(1, "main", "b", "a"), s(2, "main", "a", "b"))),
                List.of("main;a;b 2", "main;b;a 1")));
        test("L2 recursive frames are all kept", () -> eq(
                Solution.folded(List.of(s(0, "main", "f", "f"), s(1, "main", "f"), s(2, "main", "f", "f"))),
                List.of("main;f 1", "main;f;f 2")));

        test("L3 no samples give no lines", () -> eq(Solution.hottest(List.of(), 3), List.of()));
        test("L3 a sample's time goes to its innermost frame", () -> eq(
                Solution.hottest(List.of(s(0, "main", "a"), s(10, "main", "b"), s(15, "main", "a"), s(40, "main")), 5),
                List.of("a 35", "b 5")));
        test("L3 the last sample lasts zero", () -> eq(
                Solution.hottest(List.of(s(0, "main"), s(7, "main", "z")), 5), List.of("main 7")));
        test("L3 callers get only their own samples", () -> eq(
                Solution.hottest(List.of(s(0, "main", "a", "b"), s(10, "main", "a"), s(30, "main"), s(31, "main")), 5),
                List.of("a 20", "b 10", "main 1")));
        test("L3 ties go to the name that sorts first", () -> eq(
                Solution.hottest(List.of(s(0, "main", "b"), s(10, "main", "a"), s(20, "main", "c"), s(25, "main")), 5),
                List.of("a 10", "b 10", "c 5")));
        test("L3 at most k lines", () -> {
            var samples = List.of(s(0, "main", "b"), s(10, "main", "a"), s(20, "main", "c"), s(25, "main"));
            eq("k = 2", Solution.hottest(samples, 2), List.of("a 10", "b 10"));
            eq("k = 0", Solution.hottest(samples, 0), List.of());
            eq("k = 100", Solution.hottest(samples, 100), List.of("a 10", "b 10", "c 5"));
        });
        test("L3 idle samples count for nobody", () -> eq(
                Solution.hottest(List.of(s(0), s(100, "main"), s(130), s(1000, "main")), 5), List.of("main 30")));
        test("L3 recursion counts each sample once", () -> eq(
                Solution.hottest(List.of(s(0, "main", "f", "f"), s(4, "main", "f"), s(10, "main")), 5),
                List.of("f 10")));
        test("L3 totals can pass 2^31", () -> eq(
                Solution.hottest(List.of(s(0, "main", "load"), s(3_000_000_000L, "main", "load"),
                        s(6_000_000_000L, "main")), 5),
                List.of("load 6000000000")));

        test("100,000 samples through all three levels within 2 seconds", () -> {
            List<Sample> samples = bigProfile(100_000);
            List<List<?>> results = new ArrayList<>();
            within(2000, "toEvents, folded and hottest", () -> {
                results.add(Solution.toEvents(samples));
                results.add(Solution.folded(samples));
                results.add(Solution.hottest(samples, 3));
            });
            List<?> events = results.get(0);
            List<?> lines = results.get(1);
            eq("number of events", events.size(), 186_764);
            eq("last event", events.get(events.size() - 1), end(samples.get(samples.size() - 1).ts(), "main"));
            eq("number of folded lines", lines.size(), 63_917);
            eq("first and last folded lines", List.of(lines.get(0), lines.get(lines.size() - 1)),
                    List.of("main 3692", "main;fn9;fn9;fn5 1"));
            eq("top 3", results.get(2), List.of("main 39026", "fn29 21312", "fn14 21211"));
        });
        runTests();
    }
}
