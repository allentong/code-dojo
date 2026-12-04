public class Main extends Dojo {
    public static void main(String[] args) {
        test("empty string is balanced", () -> eq(Solution.isBalanced(""), true));
        test("single pair", () -> eq(Solution.isBalanced("()"), true));
        test("all three kinds, nested", () -> eq(Solution.isBalanced("{[()()]}"), true));
        test("interleaved pairs are not balanced", () -> eq(Solution.isBalanced("([)]"), false));
        test("unclosed openers", () -> eq(Solution.isBalanced("((("), false));
        test("closer before opener", () -> eq(Solution.isBalanced(")("), false));
        test("lone closer", () -> eq(Solution.isBalanced("}"), false));
        test("wrong closer", () -> eq(Solution.isBalanced("(]"), false));
        test("other characters are ignored", () -> {
            eq(Solution.isBalanced("a(b[c]d)e"), true);
            eq(Solution.isBalanced("fn main() { let v = vec![1, 2]; }"), true);
            eq(Solution.isBalanced("if (a[0] > b) {"), false);
        });
        test("deep nesting (100,000 levels)", () -> {
            int n = 100_000;
            eq(Solution.isBalanced("(".repeat(n) + ")".repeat(n)), true);
            eq(Solution.isBalanced("(".repeat(n + 1) + ")".repeat(n)), false);
        });
        runTests();
    }
}
