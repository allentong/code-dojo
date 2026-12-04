import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Main extends Dojo {
    /** Compares two lists element by element; a proper prefix comes first. */
    static <T extends Comparable<T>> int compareLists(List<T> a, List<T> b) {
        for (int i = 0; i < Math.min(a.size(), b.size()); i++) {
            int c = a.get(i).compareTo(b.get(i));
            if (c != 0) {
                return c;
            }
        }
        return Integer.compare(a.size(), b.size());
    }

    static <T extends Comparable<T>> void checkStrictlyIncreasing(List<List<T>> lists) {
        for (int i = 1; i < lists.size(); i++) {
            check(compareLists(lists.get(i - 1), lists.get(i)) < 0,
                    "entries " + (i - 1) + " and " + i + " are out of order or repeated");
        }
    }

    public static void main(String[] args) {
        test("bundles: budget 0 is one empty bundle", () -> eq(Solution.bundles(new int[] {3, 5}, 0), List.of(List.of())));
        test("bundles: nothing fits", () -> {
            eq("odd budget, even prices", Solution.bundles(new int[] {4, 6}, 5), List.of());
            eq("every price is above the budget", Solution.bundles(new int[] {7}, 3), List.of());
        });
        test("bundles: a single price", () -> eq(Solution.bundles(new int[] {3}, 9), List.of(List.of(3, 3, 3))));
        test("bundles: the classic example", () ->
                eq(Solution.bundles(new int[] {2, 3, 6, 7}, 7), List.of(List.of(2, 2, 3), List.of(7))));
        test("bundles: prices in any order", () ->
                eq(Solution.bundles(new int[] {5, 2, 3}, 8),
                        List.of(List.of(2, 2, 2, 2), List.of(2, 3, 3), List.of(3, 5))));
        test("bundles: lexicographic order", () ->
                eq(Solution.bundles(new int[] {1, 2, 3}, 4),
                        List.of(List.of(1, 1, 1, 1), List.of(1, 1, 2), List.of(1, 3), List.of(2, 2))));
        test("bundles: a bigger menu", () -> {
            var got = Solution.bundles(new int[] {2, 3, 5, 7}, 40);
            eq("number of bundles", got.size(), 90);
            eq("first bundle", got.get(0), Collections.nCopies(20, 2));
            eq("last bundle", got.get(got.size() - 1), List.of(5, 7, 7, 7, 7, 7));
            for (List<Integer> bundle : got) {
                eq("total of " + bundle, bundle.stream().mapToInt(Integer::intValue).sum(), 40);
                var ascending = new ArrayList<>(bundle);
                Collections.sort(ascending);
                check(ascending.equals(bundle), bundle + " is not ascending");
            }
            checkStrictlyIncreasing(got);
        });
        test("orderings: no items", () -> eq(Solution.orderings(List.of()), List.of(List.of())));
        test("orderings: one item", () -> eq(Solution.orderings(List.of("pizza")), List.of(List.of("pizza"))));
        test("orderings: three items in lexicographic order", () ->
                eq(Solution.orderings(List.of("pizza", "noodles", "curry")), List.of(
                        List.of("curry", "noodles", "pizza"),
                        List.of("curry", "pizza", "noodles"),
                        List.of("noodles", "curry", "pizza"),
                        List.of("noodles", "pizza", "curry"),
                        List.of("pizza", "curry", "noodles"),
                        List.of("pizza", "noodles", "curry"))));
        test("orderings: items that are prefixes of each other", () ->
                eq(Solution.orderings(List.of("ab", "a", "b")), List.of(
                        List.of("a", "ab", "b"),
                        List.of("a", "b", "ab"),
                        List.of("ab", "a", "b"),
                        List.of("ab", "b", "a"),
                        List.of("b", "a", "ab"),
                        List.of("b", "ab", "a"))));
        test("orderings: seven items", () -> {
            var items = new ArrayList<>(List.of("tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"));
            var got = Solution.orderings(items);
            eq("number of orderings", got.size(), 5040);
            eq("first", got.get(0), List.of("dumplings", "kebab", "naan", "pie", "rice", "soup", "tea"));
            eq("last", got.get(got.size() - 1), List.of("tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"));
            checkStrictlyIncreasing(got);
            eq("the input is unchanged", items, List.of("tea", "soup", "rice", "pie", "naan", "kebab", "dumplings"));
        });
        test("split: a single word", () -> eq(Solution.splitPhrase("pizza", List.of("pizza", "pie")), List.of("pizza")));
        test("split: two ways", () ->
                eq(Solution.splitPhrase("catsanddog", List.of("cat", "cats", "and", "sand", "dog")),
                        List.of("cat sand dog", "cats and dog")));
        test("split: results are sorted", () ->
                eq(Solution.splitPhrase("pineapplepenapple", List.of("apple", "pen", "applepen", "pine", "pineapple")),
                        List.of("pine apple pen apple", "pine applepen apple", "pineapple pen apple")));
        test("split: words can repeat", () -> {
            eq(Solution.splitPhrase("noodlesnoodles", List.of("noodles")), List.of("noodles noodles"));
            eq(Solution.splitPhrase("aaaa", List.of("a", "aa")), List.of("a a a a", "a a aa", "a aa a", "aa a a", "aa aa"));
        });
        test("split: no way to split", () -> {
            eq(Solution.splitPhrase("catsandog", List.of("cat", "cats", "and", "sand", "dog")), List.of());
            eq("empty dictionary", Solution.splitPhrase("pizza", List.of()), List.of());
        });
        test("split: 10,946 ways", () -> {
            var got = Solution.splitPhrase("a".repeat(20), List.of("a", "aa"));
            eq("number of splits", got.size(), 10_946);
            eq("first", got.get(0), String.join(" ", Collections.nCopies(20, "a")));
            eq("last", got.get(got.size() - 1), String.join(" ", Collections.nCopies(10, "aa")));
        });
        test("split: 40 a's and a b, no answer, within 1 s", () -> {
            String text = "a".repeat(40) + "b";
            List<List<String>> got = new ArrayList<>();
            within(1000, "splitting 40 a's and a b", () -> got.add(Solution.splitPhrase(text, List.of("a", "aa", "aaa", "aaaa"))));
            eq(got.get(0), List.of());
        });
        runTests();
    }
}
