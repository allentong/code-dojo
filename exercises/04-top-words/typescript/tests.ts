import { eq, run, test } from "./dojo.js";
import { topWords } from "./solution.js";

test("empty text has no words", () => eq(topWords("", 3), []));
test("a single word", () => eq(topWords("hello", 1), [["hello", 1]]));
test("most frequent first, ties alphabetical", () => {
  eq(topWords("The cat and the hat. THE END", 2), [
    ["the", 3],
    ["and", 1],
  ]);
});
test("k = 0 returns nothing", () => eq(topWords("a b c", 0), []));
test("k larger than the number of distinct words", () => {
  eq(topWords("b a c b", 10), [
    ["b", 2],
    ["a", 1],
    ["c", 1],
  ]);
});
test("words are case-insensitive", () => eq(topWords("Go GO go gO", 1), [["go", 4]]));
test("digits, apostrophes and hyphens separate words", () => {
  eq(topWords("don't stop-me 2night abc123def", 3), [
    ["abc", 1],
    ["def", 1],
    ["don", 1],
  ]);
});
test("ties are broken alphabetically", () => {
  eq(topWords("pear apple pear apple fig", 3), [
    ["apple", 2],
    ["pear", 2],
    ["fig", 1],
  ]);
});
test("text with only separators has no words", () => eq(topWords("123 !!! ---", 5), []));
test("larger text (60,000 words)", () => {
  const text = "alpha beta beta gamma gamma gamma ".repeat(10_000);
  eq(topWords(text, 2), [
    ["gamma", 30_000],
    ["beta", 20_000],
  ]);
});

await run();
