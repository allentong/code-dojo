import java.util.ArrayList;
import java.util.List;

public class Main extends Dojo {
    static Dep dep(String before, String after) {
        return new Dep(before, after);
    }

    public static void main(String[] args) {
        test("no tasks", () -> eq(Solution.buildOrder(List.of(), List.of()), List.of()));
        test("no dependencies runs tasks alphabetically", () ->
                eq(Solution.buildOrder(List.of("c", "a", "b"), List.of()), List.of("a", "b", "c")));
        test("a chain runs in dependency order", () ->
                eq(Solution.buildOrder(List.of("c", "b", "a"), List.of(dep("c", "b"), dep("b", "a"))),
                        List.of("c", "b", "a")));
        test("diamond", () ->
                eq(Solution.buildOrder(List.of("d", "c", "b", "a"),
                                List.of(dep("a", "b"), dep("a", "c"), dep("b", "d"), dep("c", "d"))),
                        List.of("a", "b", "c", "d")));
        test("smallest ready task runs first", () ->
                eq(Solution.buildOrder(List.of("c", "b", "a"), List.of(dep("c", "a"))), List.of("b", "c", "a")));
        test("the ready set changes as tasks finish", () ->
                eq(Solution.buildOrder(List.of("x", "y", "a", "b"), List.of(dep("y", "a"), dep("x", "b"))),
                        List.of("x", "b", "y", "a")));
        test("two-task cycle", () -> {
            var e = expectThrows(CycleException.class, () ->
                    Solution.buildOrder(List.of("a", "b"), List.of(dep("a", "b"), dep("b", "a"))));
            eq(e.blocked(), List.of("a", "b"));
            eq(e.getMessage(), "cycle among: a, b");
        });
        test("a task that depends on itself is blocked", () -> {
            var e = expectThrows(CycleException.class, () ->
                    Solution.buildOrder(List.of("a", "b"), List.of(dep("a", "a"))));
            eq(e.blocked(), List.of("a"));
        });
        test("a cycle also blocks the tasks waiting on it", () -> {
            var e = expectThrows(CycleException.class, () ->
                    Solution.buildOrder(List.of("a", "b", "c", "d"),
                            List.of(dep("a", "b"), dep("b", "c"), dep("c", "b"), dep("c", "d"))));
            eq(e.blocked(), List.of("b", "c", "d"));
        });
        test("duplicate dependencies", () ->
                eq(Solution.buildOrder(List.of("a", "b"), List.of(dep("a", "b"), dep("a", "b"))), List.of("a", "b")));
        test("1,000-task chain", () -> {
            var names = new ArrayList<String>();
            for (int i = 0; i < 1000; i++) {
                names.add("t%04d".formatted(i));
            }
            var deps = new ArrayList<Dep>();
            for (int i = 998; i >= 0; i--) {
                deps.add(dep(names.get(i), names.get(i + 1)));
            }
            within(2000, "a 1,000-task chain", () ->
                    eq(Solution.buildOrder(names.reversed(), deps), names));
        });
        runTests();
    }
}
