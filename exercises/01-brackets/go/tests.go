package main

import "strings"

func main() {
	Test("empty string is balanced", func() { Equal(IsBalanced(""), true) })
	Test("single pair", func() { Equal(IsBalanced("()"), true) })
	Test("all three kinds, nested", func() { Equal(IsBalanced("{[()()]}"), true) })
	Test("interleaved pairs are not balanced", func() { Equal(IsBalanced("([)]"), false) })
	Test("unclosed openers", func() { Equal(IsBalanced("((("), false) })
	Test("closer before opener", func() { Equal(IsBalanced(")("), false) })
	Test("lone closer", func() { Equal(IsBalanced("}"), false) })
	Test("wrong closer", func() { Equal(IsBalanced("(]"), false) })
	Test("other characters are ignored", func() {
		Equal(IsBalanced("a(b[c]d)e"), true)
		Equal(IsBalanced("fn main() { let v = vec![1, 2]; }"), true)
		Equal(IsBalanced("if (a[0] > b) {"), false)
	})
	Test("deep nesting (100,000 levels)", func() {
		n := 100_000
		Equal(IsBalanced(strings.Repeat("(", n)+strings.Repeat(")", n)), true)
		Equal(IsBalanced(strings.Repeat("(", n+1)+strings.Repeat(")", n)), false)
	})
	RunTests()
}
