import { eq, run, test, within } from "./dojo.js";
import { Autocomplete } from "./solution.js";

function withWords(entries: [string, number][]): Autocomplete {
  const ac = new Autocomplete();
  for (const [word, score] of entries) ac.add(word, score);
  return ac;
}

test("a new autocomplete is empty", () => {
  const ac = new Autocomplete();
  eq(ac.countPrefix(""), 0, 'countPrefix("")');
  eq(ac.countPrefix("a"), 0, 'countPrefix("a")');
  eq(ac.complete("", 5), [], 'complete("", 5)');
  eq(ac.complete("a", 5), [], 'complete("a", 5)');
  eq(ac.remove("ada"), false, 'remove("ada")');
});
test("countPrefix counts words under a prefix", () => {
  const ac = withWords([["ada", 5], ["adam", 3], ["grace", 9], ["linus", 4]]);
  eq(ac.countPrefix(""), 4, '""');
  eq(ac.countPrefix("a"), 2, '"a"');
  eq(ac.countPrefix("ada"), 2, '"ada"');
  eq(ac.countPrefix("adam"), 1, '"adam"');
  eq(ac.countPrefix("adamant"), 0, '"adamant"');
  eq(ac.countPrefix("grace"), 1, '"grace"');
  eq(ac.countPrefix("x"), 0, '"x"');
});
test("complete orders by score, highest first", () => {
  const ac = withWords([["linus", 4], ["lin", 7], ["linda", 9], ["lisa", 1], ["grace", 8]]);
  eq(ac.complete("li", 10), ["linda", "lin", "linus", "lisa"], '"li"');
  eq(ac.complete("lin", 10), ["linda", "lin", "linus"], '"lin"');
  eq(ac.complete("", 2), ["linda", "grace"], '""');
});
test("ties are broken alphabetically", () => {
  const ac = withWords([["bob", 5], ["bea", 5], ["ben", 5], ["bo", 6], ["bill", 5], ["cart", 2], ["car", 2], ["care", 2]]);
  eq(ac.complete("b", 10), ["bo", "bea", "ben", "bill", "bob"], '"b"');
  eq(ac.complete("b", 3), ["bo", "bea", "ben"], '"b", k = 3');
  eq(ac.complete("car", 3), ["car", "care", "cart"], '"car"');
});
test("complete returns at most k words", () => {
  const ac = withWords([["pizza", 1], ["pasta", 2], ["pho", 3], ["poke", 4]]);
  eq(ac.complete("p", 2), ["poke", "pho"], "k = 2");
  eq(ac.complete("p", 0), [], "k = 0");
  eq(ac.complete("p", 10), ["poke", "pho", "pasta", "pizza"], "k = 10");
});
test("a prefix can itself be a word", () => {
  const ac = withWords([["ada", 1], ["adam", 2], ["adams", 3]]);
  eq(ac.complete("ada", 5), ["adams", "adam", "ada"], '"ada"');
  eq(ac.complete("adam", 5), ["adams", "adam"], '"adam"');
  eq(ac.countPrefix("adam"), 2, 'countPrefix("adam")');
});
test("adding an existing word replaces its score", () => {
  const ac = withWords([["pizza", 1], ["pasta", 2], ["pizza", 10]]);
  eq(ac.complete("p", 5), ["pizza", "pasta"], "after raising pizza");
  eq(ac.countPrefix("p"), 2, 'countPrefix("p")');
  ac.add("pizza", 0);
  eq(ac.complete("p", 5), ["pasta", "pizza"], "after lowering pizza");
  eq(ac.countPrefix(""), 2, 'countPrefix("")');
});
test("remove deletes a word", () => {
  const ac = withWords([["pizza", 1], ["pasta", 2], ["noodles", 3]]);
  eq(ac.remove("pasta"), true, 'remove("pasta")');
  eq(ac.countPrefix("p"), 1, 'countPrefix("p")');
  eq(ac.countPrefix(""), 2, 'countPrefix("")');
  eq(ac.complete("p", 5), ["pizza"], 'complete("p", 5)');
  eq(ac.remove("pasta"), false, 'remove("pasta") again');
});
test("remove returns false for missing words and bare prefixes", () => {
  const ac = withWords([["noodles", 3]]);
  eq(ac.remove("noodle"), false, '"noodle"');
  eq(ac.remove("n"), false, '"n"');
  eq(ac.remove("noodless"), false, '"noodless"');
  eq(ac.remove("ramen"), false, '"ramen"');
  eq(ac.countPrefix(""), 1, 'countPrefix("")');
  eq(ac.complete("n", 5), ["noodles"], 'complete("n", 5)');
});
test("removing a word keeps longer and shorter words", () => {
  const ac = withWords([["car", 1], ["cart", 2], ["carton", 3]]);
  eq(ac.remove("cart"), true, 'remove("cart")');
  eq(ac.complete("car", 5), ["carton", "car"], 'complete("car", 5)');
  eq(ac.countPrefix("cart"), 1, 'countPrefix("cart")');
  eq(ac.remove("carton"), true, 'remove("carton")');
  eq(ac.complete("car", 5), ["car"], 'complete("car", 5) after removing carton');
  eq(ac.countPrefix("cart"), 0, 'countPrefix("cart") after removing carton');
  eq(ac.remove("car"), true, 'remove("car")');
  eq(ac.countPrefix(""), 0, 'countPrefix("") at the end');
  eq(ac.complete("", 5), [], 'complete("", 5) at the end');
});
test("a removed word can be added again", () => {
  const ac = withWords([["ramen", 5], ["udon", 4]]);
  eq(ac.remove("ramen"), true, 'remove("ramen")');
  ac.add("ramen", 2);
  eq(ac.countPrefix("ramen"), 1, 'countPrefix("ramen")');
  eq(ac.complete("", 5), ["udon", "ramen"], 'complete("", 5)');
});
test("no match gives an empty list", () => {
  const ac = withWords([["grace", 1]]);
  eq(ac.complete("gracey", 3), [], '"gracey"');
  eq(ac.complete("x", 3), [], '"x"');
  eq(ac.countPrefix("gracey"), 0, 'countPrefix("gracey")');
  eq(ac.countPrefix("gx"), 0, 'countPrefix("gx")');
});
test("scores can be zero or negative", () => {
  const ac = withWords([["ada", -5], ["alan", 0], ["ann", -1]]);
  eq(ac.complete("a", 5), ["alan", "ann", "ada"], "before remove");
  eq(ac.remove("alan"), true, 'remove("alan")');
  eq(ac.complete("a", 5), ["ann", "ada"], "after remove");
  eq(ac.countPrefix("a"), 2, 'countPrefix("a")');
});
test("100,000 words, then 30,000 calls within 1 second", () => {
  // Seeded pseudo-random words: 4 to 8 letters, scores 0 to 999.
  let state = 1;
  const next = (): number => {
    state = (state * 48271) % 2147483647;
    return state;
  };
  const letter = (): string => String.fromCharCode(97 + (next() % 26));
  const ac = new Autocomplete();
  const words: string[] = [];
  for (let i = 0; i < 100_000; i++) {
    const length = 4 + (next() % 5);
    let word = "";
    for (let j = 0; j < length; j++) word += letter();
    ac.add(word, next() % 1000);
    words.push(word);
  }
  const r = within(1000, "10,000 each of remove, complete and countPrefix", () => {
    let removed = 0;
    for (let i = 0; i < 10_000; i++) if (ac.remove(words[i * 10])) removed++;
    let returned = 0;
    let hash = 0;
    for (let i = 0; i < 10_000; i++) {
      const prefix = words[next() % 100_000].slice(0, i % 4 === 0 ? 2 : 3);
      const result = ac.complete(prefix, 1 + (next() % 10));
      returned += result.length;
      for (const word of result) {
        for (const ch of word) hash = (hash * 31 + ch.charCodeAt(0)) % 1_000_000_007;
        hash = (hash * 31 + 1) % 1_000_000_007;
      }
    }
    let counted = 0;
    for (let i = 0; i < 10_000; i++) counted += ac.countPrefix(i % 2 === 0 ? "" : letter());
    return { removed, returned, hash, counted };
  });
  eq(r, { removed: 9996, returned: 45560, hash: 233007502, counted: 465128760 }, "removed, returned, hash of the completions, counted");
  eq(ac.complete("ab", 5), ["abjdsuap", "abggccxs", "abfhrfwy", "abwqgtc", "abrw"], 'complete("ab", 5) at the end');
});

await run();
