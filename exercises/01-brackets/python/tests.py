from dojo import eq, run_tests, test
from solution import is_balanced

test("empty string is balanced", lambda: eq(is_balanced(""), True))
test("single pair", lambda: eq(is_balanced("()"), True))
test("all three kinds, nested", lambda: eq(is_balanced("{[()()]}"), True))
test("interleaved pairs are not balanced", lambda: eq(is_balanced("([)]"), False))
test("unclosed openers", lambda: eq(is_balanced("((("), False))
test("closer before opener", lambda: eq(is_balanced(")("), False))
test("lone closer", lambda: eq(is_balanced("}"), False))
test("wrong closer", lambda: eq(is_balanced("(]"), False))


def other_characters() -> None:
    eq(is_balanced("a(b[c]d)e"), True)
    eq(is_balanced("fn main() { let v = vec![1, 2]; }"), True)
    eq(is_balanced("if (a[0] > b) {"), False)


def deep_nesting() -> None:
    n = 100_000
    eq(is_balanced("(" * n + ")" * n), True)
    eq(is_balanced("(" * (n + 1) + ")" * n), False)


test("other characters are ignored", other_characters)
test("deep nesting (100,000 levels)", deep_nesting)

run_tests()
