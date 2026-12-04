mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn counts(pairs: &[(&str, usize)]) -> Vec<(String, usize)> {
    pairs.iter().map(|&(word, n)| (word.to_string(), n)).collect()
}

fn main() {
    let mut t = Suite::new();
    t.test("empty text has no words", || eq(top_words("", 3), counts(&[])));
    t.test("single word", || eq(top_words("hello", 1), counts(&[("hello", 1)])));
    t.test("readme example", || {
        eq(top_words("The cat and the hat. THE END", 2), counts(&[("the", 3), ("and", 1)]))
    });
    t.test("k of zero returns nothing", || eq(top_words("a b c a", 0), counts(&[])));
    t.test("k larger than the number of distinct words", || {
        eq(top_words("b a c b", 10), counts(&[("b", 2), ("a", 1), ("c", 1)]))
    });
    t.test("words are case-insensitive", || eq(top_words("Go GO go gO", 1), counts(&[("go", 4)])));
    t.test("digits, apostrophes and hyphens separate words", || {
        eq(
            top_words("don't stop-me 2night abc123def", 3),
            counts(&[("abc", 1), ("def", 1), ("don", 1)]),
        )
    });
    t.test("ties are broken alphabetically", || {
        eq(
            top_words("pear apple pear apple fig", 3),
            counts(&[("apple", 2), ("pear", 2), ("fig", 1)]),
        )
    });
    t.test("only separators", || eq(top_words("123 !!! ---", 5), counts(&[])));
    t.test("larger text (60,000 words)", || {
        let text = "alpha beta beta gamma gamma gamma ".repeat(10_000);
        eq(top_words(&text, 2), counts(&[("gamma", 30_000), ("beta", 20_000)]))
    });
    t.run();
}
