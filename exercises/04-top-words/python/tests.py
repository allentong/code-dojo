from dojo import eq, run_tests, test
from solution import top_words


def larger_text() -> None:
    text = "alpha beta beta gamma gamma gamma " * 10_000
    eq(top_words(text, 2), [("gamma", 30_000), ("beta", 20_000)])


test("empty text has no words", lambda: eq(top_words("", 3), []))
test("a single word", lambda: eq(top_words("hello", 1), [("hello", 1)]))
test(
    "most frequent first, ties alphabetical",
    lambda: eq(top_words("The cat and the hat. THE END", 2), [("the", 3), ("and", 1)]),
)
test("k = 0 returns nothing", lambda: eq(top_words("a b c", 0), []))
test(
    "k larger than the number of distinct words",
    lambda: eq(top_words("b a c b", 10), [("b", 2), ("a", 1), ("c", 1)]),
)
test("words are case-insensitive", lambda: eq(top_words("Go GO go gO", 1), [("go", 4)]))
test(
    "digits, apostrophes and hyphens separate words",
    lambda: eq(top_words("don't stop-me 2night abc123def", 3), [("abc", 1), ("def", 1), ("don", 1)]),
)
test(
    "ties are broken alphabetically",
    lambda: eq(top_words("pear apple pear apple fig", 3), [("apple", 2), ("pear", 2), ("fig", 1)]),
)
test("text with only separators has no words", lambda: eq(top_words("123 !!! ---", 5), []))
test("larger text (60,000 words)", larger_text)

run_tests()
