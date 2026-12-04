mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn main() {
    let mut t = Suite::new();
    t.test("empty string is balanced", || eq(is_balanced(""), true));
    t.test("single pair", || eq(is_balanced("()"), true));
    t.test("all three kinds, nested", || eq(is_balanced("{[()()]}"), true));
    t.test("interleaved pairs are not balanced", || eq(is_balanced("([)]"), false));
    t.test("unclosed openers", || eq(is_balanced("((("), false));
    t.test("closer before opener", || eq(is_balanced(")("), false));
    t.test("lone closer", || eq(is_balanced("}"), false));
    t.test("wrong closer", || eq(is_balanced("(]"), false));
    t.test("other characters are ignored", || {
        eq(is_balanced("a(b[c]d)e"), true);
        eq(is_balanced("fn main() { let v = vec![1, 2]; }"), true);
        eq(is_balanced("if (a[0] > b) {"), false);
    });
    t.test("deep nesting (100,000 levels)", || {
        let n = 100_000;
        eq(is_balanced(&("(".repeat(n) + &")".repeat(n))), true);
        eq(is_balanced(&("(".repeat(n + 1) + &")".repeat(n))), false);
    });
    t.run();
}
