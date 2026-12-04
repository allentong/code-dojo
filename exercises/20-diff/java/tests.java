import java.util.ArrayList;
import java.util.List;

public class Main extends Dojo {
    /** A fixed pseudo-random sequence, the same in every language. */
    static long[] lcg(int count) {
        long[] out = new long[count];
        long state = 1;
        for (int i = 0; i < count; i++) {
            state = state * 48271 % 2147483647;
            out[i] = state;
        }
        return out;
    }

    static List<String> side(List<String> diff, char keep) {
        List<String> out = new ArrayList<>();
        for (String line : diff) {
            if (line.charAt(0) == keep || line.charAt(0) == ' ') {
                out.add(line.substring(2));
            }
        }
        return out;
    }

    public static void main(String[] args) {
        test("edit distance: identical strings", () -> {
            eq(Solution.editDistance("kitten", "kitten"), 0);
            eq(Solution.editDistance("", ""), 0);
        });
        test("edit distance: to and from the empty string", () -> {
            eq(Solution.editDistance("", "abc"), 3);
            eq(Solution.editDistance("abc", ""), 3);
        });
        test("edit distance: one substitution", () -> eq(Solution.editDistance("cat", "cut"), 1));
        test("edit distance: classic examples", () -> {
            eq(Solution.editDistance("kitten", "sitting"), 3);
            eq(Solution.editDistance("flaw", "lawn"), 2);
            eq(Solution.editDistance("intention", "execution"), 5);
        });
        test("edit distance: is symmetric", () -> {
            eq(Solution.editDistance("sunday", "saturday"), 3);
            eq(Solution.editDistance("saturday", "sunday"), 3);
        });
        test("edit distance: case matters", () -> eq(Solution.editDistance("Ada", "ada"), 1));
        test("edit distance: nothing in common", () -> {
            eq(Solution.editDistance("abc", "xyz"), 3);
            eq(Solution.editDistance("ab", "xyz"), 3);
        });
        test("edit distance: two long strings within 2 s", () -> {
            StringBuilder sb = new StringBuilder();
            for (long s : lcg(4000)) {
                sb.append("abcd".charAt((int) (s % 4)));
            }
            String a = sb.substring(0, 2000);
            String b = sb.substring(2000);
            int[] distance = new int[1];
            within(2000, "editDistance on 2,000 x 2,000", () -> distance[0] = Solution.editDistance(a, b));
            eq(distance[0], 1058);
        });
        test("diff: both files empty", () -> eq(Solution.diffLines(List.of(), List.of()), List.of()));
        test("diff: identical files keep every line", () -> {
            eq(Solution.diffLines(List.of("a", "b", "c"), List.of("a", "b", "c")), List.of("  a", "  b", "  c"));
        });
        test("diff: every line added or removed", () -> {
            eq(Solution.diffLines(List.of(), List.of("x", "y")), List.of("+ x", "+ y"));
            eq(Solution.diffLines(List.of("x", "y"), List.of()), List.of("- x", "- y"));
        });
        test("diff: one changed line is a removal then an addition", () -> {
            eq(Solution.diffLines(List.of("a", "b", "c"), List.of("a", "B", "c")), List.of("  a", "- b", "+ B", "  c"));
            eq(Solution.diffLines(List.of("x"), List.of("y")), List.of("- x", "+ y"));
        });
        test("diff: lines inserted in the middle", () -> {
            eq(Solution.diffLines(List.of("a", "d"), List.of("a", "b", "c", "d")), List.of("  a", "+ b", "+ c", "  d"));
        });
        test("diff: keeps the longest common part", () -> {
            eq(Solution.diffLines(List.of("a", "b", "c", "d", "e"), List.of("e", "a", "b", "c", "d")),
                    List.of("+ e", "  a", "  b", "  c", "  d", "- e"));
            eq(Solution.diffLines(List.of("e", "a", "b", "c", "d"), List.of("a", "b", "c", "d", "e")),
                    List.of("- e", "  a", "  b", "  c", "  d", "+ e"));
        });
        test("diff: ties prefer removing from a", () -> {
            eq(Solution.diffLines(List.of("a", "b"), List.of("b", "a")), List.of("- a", "  b", "+ a"));
            eq(Solution.diffLines(List.of("x", "x", "y"), List.of("x", "y", "y")), List.of("  x", "- x", "  y", "+ y"));
        });
        test("diff: lines are compared exactly", () -> {
            eq(Solution.diffLines(List.of("a", "", "b "), List.of("a", "", "b")), List.of("  a", "  ", "- b ", "+ b"));
        });
        test("diff: config file", () -> {
            eq(Solution.diffLines(
                    List.of("host = example.com", "port = 8080", "debug = false", "workers = 4"),
                    List.of("host = example.com", "port = 9090", "debug = false", "workers = 4", "timeout = 30")),
                    List.of("  host = example.com", "- port = 8080", "+ port = 9090", "  debug = false", "  workers = 4",
                            "+ timeout = 30"));
        });
        test("diff: two 1,000-line files within 2 s", () -> {
            List<String> all = new ArrayList<>();
            for (long s : lcg(2000)) {
                all.add("item " + (s % 30));
            }
            List<String> a = all.subList(0, 1000);
            List<String> b = all.subList(1000, 2000);
            List<List<String>> result = new ArrayList<>();
            within(2000, "diffLines on 1,000 x 1,000", () -> result.add(Solution.diffLines(a, b)));
            List<String> diff = result.get(0);
            long kept = diff.stream().filter(line -> line.startsWith("  ")).count();
            eq("kept lines (the LCS length)", kept, 303L);
            eq("diff length", diff.size(), 1697);
            eq("first six lines", diff.subList(0, 6),
                    List.of("+ item 19", "+ item 21", "+ item 10", "+ item 4", "+ item 20", "  item 1"));
            check(side(diff, '-').equals(a), "kept and removed lines don't rebuild a");
            check(side(diff, '+').equals(b), "kept and added lines don't rebuild b");
        });
        runTests();
    }
}
