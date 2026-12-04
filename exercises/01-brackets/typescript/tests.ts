import { eq, run, test } from "./dojo.js";
import { isBalanced } from "./solution.js";

test("empty string is balanced", () => eq(isBalanced(""), true));
test("single pair", () => eq(isBalanced("()"), true));
test("all three kinds, nested", () => eq(isBalanced("{[()()]}"), true));
test("interleaved pairs are not balanced", () => eq(isBalanced("([)]"), false));
test("unclosed openers", () => eq(isBalanced("((("), false));
test("closer before opener", () => eq(isBalanced(")("), false));
test("lone closer", () => eq(isBalanced("}"), false));
test("wrong closer", () => eq(isBalanced("(]"), false));
test("other characters are ignored", () => {
  eq(isBalanced("a(b[c]d)e"), true);
  eq(isBalanced("fn main() { let v = vec![1, 2]; }"), true);
  eq(isBalanced("if (a[0] > b) {"), false);
});
test("deep nesting (100,000 levels)", () => {
  const n = 100_000;
  eq(isBalanced("(".repeat(n) + ")".repeat(n)), true);
  eq(isBalanced("(".repeat(n + 1) + ")".repeat(n)), false);
});

await run();
