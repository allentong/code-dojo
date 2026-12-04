import java.util.ArrayList;
import java.util.List;

public class Main extends Dojo {
    static Autocomplete withWords(Object... wordsAndScores) {
        var ac = new Autocomplete();
        for (int i = 0; i < wordsAndScores.length; i += 2) {
            ac.add((String) wordsAndScores[i], (Integer) wordsAndScores[i + 1]);
        }
        return ac;
    }

    // Seeded pseudo-random generator shared by the last test.
    static long state = 1;

    static int next() {
        state = state * 48271 % 2147483647;
        return (int) state;
    }

    static char letter() {
        return (char) ('a' + next() % 26);
    }

    public static void main(String[] args) {
        test("a new autocomplete is empty", () -> {
            var ac = new Autocomplete();
            eq("countPrefix(\"\")", ac.countPrefix(""), 0);
            eq("countPrefix(\"a\")", ac.countPrefix("a"), 0);
            eq("complete(\"\", 5)", ac.complete("", 5), List.of());
            eq("complete(\"a\", 5)", ac.complete("a", 5), List.of());
            eq("remove(\"ada\")", ac.remove("ada"), false);
        });
        test("countPrefix counts words under a prefix", () -> {
            var ac = withWords("ada", 5, "adam", 3, "grace", 9, "linus", 4);
            eq("\"\"", ac.countPrefix(""), 4);
            eq("\"a\"", ac.countPrefix("a"), 2);
            eq("\"ada\"", ac.countPrefix("ada"), 2);
            eq("\"adam\"", ac.countPrefix("adam"), 1);
            eq("\"adamant\"", ac.countPrefix("adamant"), 0);
            eq("\"grace\"", ac.countPrefix("grace"), 1);
            eq("\"x\"", ac.countPrefix("x"), 0);
        });
        test("complete orders by score, highest first", () -> {
            var ac = withWords("linus", 4, "lin", 7, "linda", 9, "lisa", 1, "grace", 8);
            eq("\"li\"", ac.complete("li", 10), List.of("linda", "lin", "linus", "lisa"));
            eq("\"lin\"", ac.complete("lin", 10), List.of("linda", "lin", "linus"));
            eq("\"\"", ac.complete("", 2), List.of("linda", "grace"));
        });
        test("ties are broken alphabetically", () -> {
            var ac = withWords("bob", 5, "bea", 5, "ben", 5, "bo", 6, "bill", 5, "cart", 2, "car", 2, "care", 2);
            eq("\"b\"", ac.complete("b", 10), List.of("bo", "bea", "ben", "bill", "bob"));
            eq("\"b\", k = 3", ac.complete("b", 3), List.of("bo", "bea", "ben"));
            eq("\"car\"", ac.complete("car", 3), List.of("car", "care", "cart"));
        });
        test("complete returns at most k words", () -> {
            var ac = withWords("pizza", 1, "pasta", 2, "pho", 3, "poke", 4);
            eq("k = 2", ac.complete("p", 2), List.of("poke", "pho"));
            eq("k = 0", ac.complete("p", 0), List.of());
            eq("k = 10", ac.complete("p", 10), List.of("poke", "pho", "pasta", "pizza"));
        });
        test("a prefix can itself be a word", () -> {
            var ac = withWords("ada", 1, "adam", 2, "adams", 3);
            eq("\"ada\"", ac.complete("ada", 5), List.of("adams", "adam", "ada"));
            eq("\"adam\"", ac.complete("adam", 5), List.of("adams", "adam"));
            eq("countPrefix(\"adam\")", ac.countPrefix("adam"), 2);
        });
        test("adding an existing word replaces its score", () -> {
            var ac = withWords("pizza", 1, "pasta", 2, "pizza", 10);
            eq("after raising pizza", ac.complete("p", 5), List.of("pizza", "pasta"));
            eq("countPrefix(\"p\")", ac.countPrefix("p"), 2);
            ac.add("pizza", 0);
            eq("after lowering pizza", ac.complete("p", 5), List.of("pasta", "pizza"));
            eq("countPrefix(\"\")", ac.countPrefix(""), 2);
        });
        test("remove deletes a word", () -> {
            var ac = withWords("pizza", 1, "pasta", 2, "noodles", 3);
            eq("remove(\"pasta\")", ac.remove("pasta"), true);
            eq("countPrefix(\"p\")", ac.countPrefix("p"), 1);
            eq("countPrefix(\"\")", ac.countPrefix(""), 2);
            eq("complete(\"p\", 5)", ac.complete("p", 5), List.of("pizza"));
            eq("remove(\"pasta\") again", ac.remove("pasta"), false);
        });
        test("remove returns false for missing words and bare prefixes", () -> {
            var ac = withWords("noodles", 3);
            eq("\"noodle\"", ac.remove("noodle"), false);
            eq("\"n\"", ac.remove("n"), false);
            eq("\"noodless\"", ac.remove("noodless"), false);
            eq("\"ramen\"", ac.remove("ramen"), false);
            eq("countPrefix(\"\")", ac.countPrefix(""), 1);
            eq("complete(\"n\", 5)", ac.complete("n", 5), List.of("noodles"));
        });
        test("removing a word keeps longer and shorter words", () -> {
            var ac = withWords("car", 1, "cart", 2, "carton", 3);
            eq("remove(\"cart\")", ac.remove("cart"), true);
            eq("complete(\"car\", 5)", ac.complete("car", 5), List.of("carton", "car"));
            eq("countPrefix(\"cart\")", ac.countPrefix("cart"), 1);
            eq("remove(\"carton\")", ac.remove("carton"), true);
            eq("complete(\"car\", 5) after removing carton", ac.complete("car", 5), List.of("car"));
            eq("countPrefix(\"cart\") after removing carton", ac.countPrefix("cart"), 0);
            eq("remove(\"car\")", ac.remove("car"), true);
            eq("countPrefix(\"\") at the end", ac.countPrefix(""), 0);
            eq("complete(\"\", 5) at the end", ac.complete("", 5), List.of());
        });
        test("a removed word can be added again", () -> {
            var ac = withWords("ramen", 5, "udon", 4);
            eq("remove(\"ramen\")", ac.remove("ramen"), true);
            ac.add("ramen", 2);
            eq("countPrefix(\"ramen\")", ac.countPrefix("ramen"), 1);
            eq("complete(\"\", 5)", ac.complete("", 5), List.of("udon", "ramen"));
        });
        test("no match gives an empty list", () -> {
            var ac = withWords("grace", 1);
            eq("\"gracey\"", ac.complete("gracey", 3), List.of());
            eq("\"x\"", ac.complete("x", 3), List.of());
            eq("countPrefix(\"gracey\")", ac.countPrefix("gracey"), 0);
            eq("countPrefix(\"gx\")", ac.countPrefix("gx"), 0);
        });
        test("scores can be zero or negative", () -> {
            var ac = withWords("ada", -5, "alan", 0, "ann", -1);
            eq("before remove", ac.complete("a", 5), List.of("alan", "ann", "ada"));
            eq("remove(\"alan\")", ac.remove("alan"), true);
            eq("after remove", ac.complete("a", 5), List.of("ann", "ada"));
            eq("countPrefix(\"a\")", ac.countPrefix("a"), 2);
        });
        test("100,000 words, then 30,000 calls within 1 second", () -> {
            // Seeded pseudo-random words: 4 to 8 letters, scores 0 to 999.
            state = 1;
            var ac = new Autocomplete();
            List<String> words = new ArrayList<>();
            for (int i = 0; i < 100_000; i++) {
                int length = 4 + next() % 5;
                var word = new StringBuilder();
                for (int j = 0; j < length; j++) {
                    word.append(letter());
                }
                ac.add(word.toString(), next() % 1000);
                words.add(word.toString());
            }
            long[] r = new long[4];
            within(1000, "10,000 each of remove, complete and countPrefix", () -> {
                for (int i = 0; i < 10_000; i++) {
                    if (ac.remove(words.get(i * 10))) {
                        r[0]++;
                    }
                }
                for (int i = 0; i < 10_000; i++) {
                    String prefix = words.get(next() % 100_000).substring(0, i % 4 == 0 ? 2 : 3);
                    List<String> result = ac.complete(prefix, 1 + next() % 10);
                    r[1] += result.size();
                    for (String word : result) {
                        for (int j = 0; j < word.length(); j++) {
                            r[2] = (r[2] * 31 + word.charAt(j)) % 1_000_000_007;
                        }
                        r[2] = (r[2] * 31 + 1) % 1_000_000_007;
                    }
                }
                for (int i = 0; i < 10_000; i++) {
                    r[3] += ac.countPrefix(i % 2 == 0 ? "" : String.valueOf(letter()));
                }
            });
            eq("removed, returned, hash of the completions, counted",
                    List.of(r[0], r[1], r[2], r[3]), List.of(9996L, 45560L, 233007502L, 465128760L));
            eq("complete(\"ab\", 5) at the end", ac.complete("ab", 5),
                    List.of("abjdsuap", "abggccxs", "abfhrfwy", "abwqgtc", "abrw"));
        });
        runTests();
    }
}
