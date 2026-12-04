package main

import "strings"

func main() {
	Test("encode empty string", func() { Equal(Encode(""), "") })
	Test("encode single character", func() { Equal(Encode("a"), "1a") })
	Test("encode runs", func() { Equal(Encode("aaabccdddd"), "3a1b2c4d") })
	Test("encode without repeats", func() { Equal(Encode("abcabc"), "1a1b1c1a1b1c") })
	Test("spaces and punctuation are ordinary characters", func() { Equal(Encode("  hi!!"), "2 1h1i2!") })
	Test("counts can have several digits", func() { Equal(Encode(strings.Repeat("a", 12)+"b"), "12a1b") })
	Test("decode empty string", func() { Equal(Decode(""), "") })
	Test("decode runs", func() { Equal(Decode("3a1b2c4d"), "aaabccdddd") })
	Test("decode multi-digit counts", func() {
		Equal(Decode("10x2y"), strings.Repeat("x", 10)+"yy")
		Equal(Decode("100z"), strings.Repeat("z", 100))
	})
	Test("decode spaces and punctuation", func() { Equal(Decode("2 1h1i2!"), "  hi!!") })
	Test("decode undoes encode", func() {
		for _, s := range []string{"hello  world", strings.Repeat("z", 30), "a.b..c...", "x"} {
			EqualMsg(s, Decode(Encode(s)), s)
		}
	})
	Test("long input (200,000 characters) within 2 s", func() {
		// Run i is letter 'a'+i%26 repeated i%9+1 times, so neighbouring runs
		// never share a letter and every count is a single digit.
		const size = 200_000
		var input, want strings.Builder
		for i := 0; input.Len() < size; i++ {
			n := min(i%9+1, size-input.Len())
			c := byte('a' + i%26)
			input.WriteString(strings.Repeat(string(c), n))
			want.WriteByte(byte('0' + n))
			want.WriteByte(c)
		}
		s := input.String()
		var encoded, decoded string
		Within(2000, "encoding and decoding 200,000 characters", func() {
			encoded = Encode(s)
			decoded = Decode(encoded)
		})
		Check(encoded == want.String(), "Encode returned %d characters starting %q; expected %d starting %q",
			len(encoded), encoded[:min(len(encoded), 20)], want.Len(), want.String()[:20])
		Check(decoded == s, "Decode(Encode(s)) returned %d characters; expected the original %d", len(decoded), len(s))
	})
	RunTests()
}
