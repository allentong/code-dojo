mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn with_words(entries: &[(&str, i32)]) -> Autocomplete {
    let mut ac = Autocomplete::new();
    for &(word, score) in entries {
        ac.add(word, score);
    }
    ac
}

fn strings(words: &[&str]) -> Vec<String> {
    words.iter().map(|w| w.to_string()).collect()
}

fn main() {
    let mut t = Suite::new();
    t.test("a new autocomplete is empty", || {
        let mut ac = Autocomplete::new();
        eq_msg("count_prefix(\"\")", ac.count_prefix(""), 0);
        eq_msg("count_prefix(\"a\")", ac.count_prefix("a"), 0);
        eq_msg("complete(\"\", 5)", ac.complete("", 5), strings(&[]));
        eq_msg("complete(\"a\", 5)", ac.complete("a", 5), strings(&[]));
        eq_msg("remove(\"ada\")", ac.remove("ada"), false);
    });
    t.test("countPrefix counts words under a prefix", || {
        let ac = with_words(&[("ada", 5), ("adam", 3), ("grace", 9), ("linus", 4)]);
        eq_msg("\"\"", ac.count_prefix(""), 4);
        eq_msg("\"a\"", ac.count_prefix("a"), 2);
        eq_msg("\"ada\"", ac.count_prefix("ada"), 2);
        eq_msg("\"adam\"", ac.count_prefix("adam"), 1);
        eq_msg("\"adamant\"", ac.count_prefix("adamant"), 0);
        eq_msg("\"grace\"", ac.count_prefix("grace"), 1);
        eq_msg("\"x\"", ac.count_prefix("x"), 0);
    });
    t.test("complete orders by score, highest first", || {
        let ac = with_words(&[("linus", 4), ("lin", 7), ("linda", 9), ("lisa", 1), ("grace", 8)]);
        eq_msg("\"li\"", ac.complete("li", 10), strings(&["linda", "lin", "linus", "lisa"]));
        eq_msg("\"lin\"", ac.complete("lin", 10), strings(&["linda", "lin", "linus"]));
        eq_msg("\"\"", ac.complete("", 2), strings(&["linda", "grace"]));
    });
    t.test("ties are broken alphabetically", || {
        let ac = with_words(&[
            ("bob", 5),
            ("bea", 5),
            ("ben", 5),
            ("bo", 6),
            ("bill", 5),
            ("cart", 2),
            ("car", 2),
            ("care", 2),
        ]);
        eq_msg("\"b\"", ac.complete("b", 10), strings(&["bo", "bea", "ben", "bill", "bob"]));
        eq_msg("\"b\", k = 3", ac.complete("b", 3), strings(&["bo", "bea", "ben"]));
        eq_msg("\"car\"", ac.complete("car", 3), strings(&["car", "care", "cart"]));
    });
    t.test("complete returns at most k words", || {
        let ac = with_words(&[("pizza", 1), ("pasta", 2), ("pho", 3), ("poke", 4)]);
        eq_msg("k = 2", ac.complete("p", 2), strings(&["poke", "pho"]));
        eq_msg("k = 0", ac.complete("p", 0), strings(&[]));
        eq_msg("k = 10", ac.complete("p", 10), strings(&["poke", "pho", "pasta", "pizza"]));
    });
    t.test("a prefix can itself be a word", || {
        let ac = with_words(&[("ada", 1), ("adam", 2), ("adams", 3)]);
        eq_msg("\"ada\"", ac.complete("ada", 5), strings(&["adams", "adam", "ada"]));
        eq_msg("\"adam\"", ac.complete("adam", 5), strings(&["adams", "adam"]));
        eq_msg("count_prefix(\"adam\")", ac.count_prefix("adam"), 2);
    });
    t.test("adding an existing word replaces its score", || {
        let mut ac = with_words(&[("pizza", 1), ("pasta", 2), ("pizza", 10)]);
        eq_msg("after raising pizza", ac.complete("p", 5), strings(&["pizza", "pasta"]));
        eq_msg("count_prefix(\"p\")", ac.count_prefix("p"), 2);
        ac.add("pizza", 0);
        eq_msg("after lowering pizza", ac.complete("p", 5), strings(&["pasta", "pizza"]));
        eq_msg("count_prefix(\"\")", ac.count_prefix(""), 2);
    });
    t.test("remove deletes a word", || {
        let mut ac = with_words(&[("pizza", 1), ("pasta", 2), ("noodles", 3)]);
        eq_msg("remove(\"pasta\")", ac.remove("pasta"), true);
        eq_msg("count_prefix(\"p\")", ac.count_prefix("p"), 1);
        eq_msg("count_prefix(\"\")", ac.count_prefix(""), 2);
        eq_msg("complete(\"p\", 5)", ac.complete("p", 5), strings(&["pizza"]));
        eq_msg("remove(\"pasta\") again", ac.remove("pasta"), false);
    });
    t.test("remove returns false for missing words and bare prefixes", || {
        let mut ac = with_words(&[("noodles", 3)]);
        eq_msg("\"noodle\"", ac.remove("noodle"), false);
        eq_msg("\"n\"", ac.remove("n"), false);
        eq_msg("\"noodless\"", ac.remove("noodless"), false);
        eq_msg("\"ramen\"", ac.remove("ramen"), false);
        eq_msg("count_prefix(\"\")", ac.count_prefix(""), 1);
        eq_msg("complete(\"n\", 5)", ac.complete("n", 5), strings(&["noodles"]));
    });
    t.test("removing a word keeps longer and shorter words", || {
        let mut ac = with_words(&[("car", 1), ("cart", 2), ("carton", 3)]);
        eq_msg("remove(\"cart\")", ac.remove("cart"), true);
        eq_msg("complete(\"car\", 5)", ac.complete("car", 5), strings(&["carton", "car"]));
        eq_msg("count_prefix(\"cart\")", ac.count_prefix("cart"), 1);
        eq_msg("remove(\"carton\")", ac.remove("carton"), true);
        eq_msg("complete(\"car\", 5) after removing carton", ac.complete("car", 5), strings(&["car"]));
        eq_msg("count_prefix(\"cart\") after removing carton", ac.count_prefix("cart"), 0);
        eq_msg("remove(\"car\")", ac.remove("car"), true);
        eq_msg("count_prefix(\"\") at the end", ac.count_prefix(""), 0);
        eq_msg("complete(\"\", 5) at the end", ac.complete("", 5), strings(&[]));
    });
    t.test("a removed word can be added again", || {
        let mut ac = with_words(&[("ramen", 5), ("udon", 4)]);
        eq_msg("remove(\"ramen\")", ac.remove("ramen"), true);
        ac.add("ramen", 2);
        eq_msg("count_prefix(\"ramen\")", ac.count_prefix("ramen"), 1);
        eq_msg("complete(\"\", 5)", ac.complete("", 5), strings(&["udon", "ramen"]));
    });
    t.test("no match gives an empty list", || {
        let ac = with_words(&[("grace", 1)]);
        eq_msg("\"gracey\"", ac.complete("gracey", 3), strings(&[]));
        eq_msg("\"x\"", ac.complete("x", 3), strings(&[]));
        eq_msg("count_prefix(\"gracey\")", ac.count_prefix("gracey"), 0);
        eq_msg("count_prefix(\"gx\")", ac.count_prefix("gx"), 0);
    });
    t.test("scores can be zero or negative", || {
        let mut ac = with_words(&[("ada", -5), ("alan", 0), ("ann", -1)]);
        eq_msg("before remove", ac.complete("a", 5), strings(&["alan", "ann", "ada"]));
        eq_msg("remove(\"alan\")", ac.remove("alan"), true);
        eq_msg("after remove", ac.complete("a", 5), strings(&["ann", "ada"]));
        eq_msg("count_prefix(\"a\")", ac.count_prefix("a"), 2);
    });
    t.test("100,000 words, then 30,000 calls within 1 second", || {
        // Seeded pseudo-random words: 4 to 8 letters, scores 0 to 999.
        let mut state: u64 = 1;
        let mut next = move || {
            state = state * 48_271 % 2_147_483_647;
            state
        };
        let mut ac = Autocomplete::new();
        let mut words: Vec<String> = Vec::with_capacity(100_000);
        for _ in 0..100_000 {
            let length = 4 + next() % 5;
            let word: String = (0..length).map(|_| (b'a' + (next() % 26) as u8) as char).collect();
            ac.add(&word, (next() % 1000) as i32);
            words.push(word);
        }
        let (removed, returned, hash, counted) = within(1000, "10,000 each of remove, complete and count_prefix", || {
            let mut removed = 0;
            for i in 0..10_000 {
                if ac.remove(&words[i * 10]) {
                    removed += 1;
                }
            }
            let (mut returned, mut hash) = (0, 0u64);
            for i in 0..10_000 {
                let word = &words[(next() % 100_000) as usize];
                let prefix = &word[..if i % 4 == 0 { 2 } else { 3 }];
                let result = ac.complete(prefix, (1 + next() % 10) as usize);
                returned += result.len();
                for word in &result {
                    for b in word.bytes() {
                        hash = (hash * 31 + b as u64) % 1_000_000_007;
                    }
                    hash = (hash * 31 + 1) % 1_000_000_007;
                }
            }
            let mut counted = 0;
            for i in 0..10_000 {
                let prefix = if i % 2 == 0 { String::new() } else { ((b'a' + (next() % 26) as u8) as char).to_string() };
                counted += ac.count_prefix(&prefix);
            }
            (removed, returned, hash, counted)
        });
        eq_msg(
            "removed, returned, hash of the completions, counted",
            (removed, returned, hash, counted),
            (9996, 45560, 233007502, 465128760),
        );
        eq_msg(
            "complete(\"ab\", 5) at the end",
            ac.complete("ab", 5),
            strings(&["abjdsuap", "abggccxs", "abfhrfwy", "abwqgtc", "abrw"]),
        );
    });
    t.run();
}
