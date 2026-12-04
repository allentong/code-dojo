import java.util.List;

public class Main extends Dojo {
    static WordCount wc(String word, int count) {
        return new WordCount(word, count);
    }

    public static void main(String[] args) {
        test("empty text has no words", () -> eq(Solution.topWords("", 3), List.of()));
        test("single word", () -> eq(Solution.topWords("hello", 1), List.of(wc("hello", 1))));
        test("counts are case-insensitive and ties are alphabetical", () ->
                eq(Solution.topWords("The cat and the hat. THE END", 2), List.of(wc("the", 3), wc("and", 1))));
        test("k = 0 gives an empty list", () -> eq(Solution.topWords("a b c", 0), List.of()));
        test("k larger than the number of distinct words", () ->
                eq(Solution.topWords("b a c b", 10), List.of(wc("b", 2), wc("a", 1), wc("c", 1))));
        test("mixed case counts as one word", () -> eq(Solution.topWords("Go GO go gO", 1), List.of(wc("go", 4))));
        test("digits, apostrophes and hyphens separate words", () ->
                eq(Solution.topWords("don't stop-me 2night abc123def", 3),
                        List.of(wc("abc", 1), wc("def", 1), wc("don", 1))));
        test("equal counts are ordered alphabetically", () ->
                eq(Solution.topWords("pear apple pear apple fig", 3),
                        List.of(wc("apple", 2), wc("pear", 2), wc("fig", 1))));
        test("only separators", () -> eq(Solution.topWords("123 !!! ---", 5), List.of()));
        test("larger text (60,000 words)", () -> {
            String text = "alpha beta beta gamma gamma gamma ".repeat(10_000);
            within(2000, "topWords on 60,000 words", () ->
                    eq(Solution.topWords(text, 2), List.of(wc("gamma", 30_000), wc("beta", 20_000))));
        });
        runTests();
    }
}
