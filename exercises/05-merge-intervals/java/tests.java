import java.util.ArrayList;
import java.util.List;

public class Main extends Dojo {
    static Interval iv(int start, int end) {
        return new Interval(start, end);
    }

    public static void main(String[] args) {
        test("empty list", () -> eq(Solution.merge(List.of()), List.of()));
        test("single interval", () -> eq(Solution.merge(List.of(iv(1, 3))), List.of(iv(1, 3))));
        test("overlapping intervals merge", () ->
                eq(Solution.merge(List.of(iv(1, 3), iv(2, 6), iv(8, 10), iv(15, 18))),
                        List.of(iv(1, 6), iv(8, 10), iv(15, 18))));
        test("touching intervals merge", () -> eq(Solution.merge(List.of(iv(1, 4), iv(4, 5))), List.of(iv(1, 5))));
        test("a gap keeps intervals apart", () ->
                eq(Solution.merge(List.of(iv(1, 2), iv(3, 4))), List.of(iv(1, 2), iv(3, 4))));
        test("contained intervals disappear", () ->
                eq(Solution.merge(List.of(iv(1, 10), iv(2, 3), iv(4, 5))), List.of(iv(1, 10))));
        test("unsorted input comes back sorted", () ->
                eq(Solution.merge(List.of(iv(8, 9), iv(1, 3), iv(2, 4), iv(6, 7))),
                        List.of(iv(1, 4), iv(6, 7), iv(8, 9))));
        test("duplicate intervals", () -> eq(Solution.merge(List.of(iv(2, 3), iv(2, 3))), List.of(iv(2, 3))));
        test("negative and zero-width intervals", () ->
                eq(Solution.merge(List.of(iv(-5, -1), iv(-1, -1), iv(0, 0))), List.of(iv(-5, -1), iv(0, 0))));
        test("a chain of touching intervals merges into one", () ->
                eq(Solution.merge(List.of(iv(1, 2), iv(2, 3), iv(3, 4), iv(4, 5))), List.of(iv(1, 5))));
        test("input is not modified", () -> {
            // List.of is immutable: sorting it in place throws UnsupportedOperationException.
            eq(Solution.merge(List.of(iv(3, 4), iv(1, 2))), List.of(iv(1, 2), iv(3, 4)));
            var input = new ArrayList<>(List.of(iv(5, 6), iv(1, 3), iv(2, 4)));
            var copy = List.copyOf(input);
            Solution.merge(input);
            eq("input after merge", input, copy);
        });
        test("10,000 shuffled intervals merge into one", () -> {
            var input = new ArrayList<Interval>();
            for (int i = 9_999; i >= 0; i--) {
                input.add(iv(i, i + 1));
            }
            within(2000, "merging 10,000 intervals", () -> eq(Solution.merge(input), List.of(iv(0, 10_000))));
        });
        runTests();
    }
}
