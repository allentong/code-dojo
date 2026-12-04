package main

import (
	"fmt"
	"slices"
	"strings"
)

// lcg returns a fixed pseudo-random sequence, the same in every language.
func lcg(count int) []int {
	out := make([]int, count)
	state := 1
	for i := range out {
		state = state * 48_271 % 2_147_483_647
		out[i] = state
	}
	return out
}

func main() {
	Test("edit distance: identical strings", func() {
		Equal(EditDistance("kitten", "kitten"), 0)
		Equal(EditDistance("", ""), 0)
	})
	Test("edit distance: to and from the empty string", func() {
		Equal(EditDistance("", "abc"), 3)
		Equal(EditDistance("abc", ""), 3)
	})
	Test("edit distance: one substitution", func() { Equal(EditDistance("cat", "cut"), 1) })
	Test("edit distance: classic examples", func() {
		Equal(EditDistance("kitten", "sitting"), 3)
		Equal(EditDistance("flaw", "lawn"), 2)
		Equal(EditDistance("intention", "execution"), 5)
	})
	Test("edit distance: is symmetric", func() {
		Equal(EditDistance("sunday", "saturday"), 3)
		Equal(EditDistance("saturday", "sunday"), 3)
	})
	Test("edit distance: case matters", func() { Equal(EditDistance("Ada", "ada"), 1) })
	Test("edit distance: nothing in common", func() {
		Equal(EditDistance("abc", "xyz"), 3)
		Equal(EditDistance("ab", "xyz"), 3)
	})
	Test("edit distance: two long strings within 2 s", func() {
		var sb strings.Builder
		for _, s := range lcg(4000) {
			sb.WriteByte("abcd"[s%4])
		}
		chars := sb.String()
		a, b := chars[:2000], chars[2000:]
		var distance int
		Within(2000, "EditDistance on 2,000 x 2,000", func() { distance = EditDistance(a, b) })
		Equal(distance, 1058)
	})
	Test("diff: both files empty", func() { Equal(DiffLines(nil, nil), []string{}) })
	Test("diff: identical files keep every line", func() {
		Equal(DiffLines([]string{"a", "b", "c"}, []string{"a", "b", "c"}), []string{"  a", "  b", "  c"})
	})
	Test("diff: every line added or removed", func() {
		Equal(DiffLines(nil, []string{"x", "y"}), []string{"+ x", "+ y"})
		Equal(DiffLines([]string{"x", "y"}, nil), []string{"- x", "- y"})
	})
	Test("diff: one changed line is a removal then an addition", func() {
		Equal(DiffLines([]string{"a", "b", "c"}, []string{"a", "B", "c"}), []string{"  a", "- b", "+ B", "  c"})
		Equal(DiffLines([]string{"x"}, []string{"y"}), []string{"- x", "+ y"})
	})
	Test("diff: lines inserted in the middle", func() {
		Equal(DiffLines([]string{"a", "d"}, []string{"a", "b", "c", "d"}), []string{"  a", "+ b", "+ c", "  d"})
	})
	Test("diff: keeps the longest common part", func() {
		Equal(DiffLines([]string{"a", "b", "c", "d", "e"}, []string{"e", "a", "b", "c", "d"}),
			[]string{"+ e", "  a", "  b", "  c", "  d", "- e"})
		Equal(DiffLines([]string{"e", "a", "b", "c", "d"}, []string{"a", "b", "c", "d", "e"}),
			[]string{"- e", "  a", "  b", "  c", "  d", "+ e"})
	})
	Test("diff: ties prefer removing from a", func() {
		Equal(DiffLines([]string{"a", "b"}, []string{"b", "a"}), []string{"- a", "  b", "+ a"})
		Equal(DiffLines([]string{"x", "x", "y"}, []string{"x", "y", "y"}), []string{"  x", "- x", "  y", "+ y"})
	})
	Test("diff: lines are compared exactly", func() {
		Equal(DiffLines([]string{"a", "", "b "}, []string{"a", "", "b"}), []string{"  a", "  ", "- b ", "+ b"})
	})
	Test("diff: config file", func() {
		Equal(DiffLines(
			[]string{"host = example.com", "port = 8080", "debug = false", "workers = 4"},
			[]string{"host = example.com", "port = 9090", "debug = false", "workers = 4", "timeout = 30"},
		), []string{"  host = example.com", "- port = 8080", "+ port = 9090", "  debug = false", "  workers = 4", "+ timeout = 30"})
	})
	Test("diff: two 1,000-line files within 2 s", func() {
		var all []string
		for _, s := range lcg(2000) {
			all = append(all, fmt.Sprintf("item %d", s%30))
		}
		a, b := all[:1000], all[1000:]
		var diff []string
		Within(2000, "DiffLines on 1,000 x 1,000", func() { diff = DiffLines(a, b) })
		kept := 0
		for _, line := range diff {
			if strings.HasPrefix(line, "  ") {
				kept++
			}
		}
		EqualMsg("kept lines (the LCS length)", kept, 303)
		EqualMsg("diff length", len(diff), 1697)
		EqualMsg("first six lines", diff[:6], []string{"+ item 19", "+ item 21", "+ item 10", "+ item 4", "+ item 20", "  item 1"})
		side := func(keep byte) []string {
			var out []string
			for _, line := range diff {
				if line[0] == keep || line[0] == ' ' {
					out = append(out, line[2:])
				}
			}
			return out
		}
		Check(slices.Equal(side('-'), a), "kept and removed lines don't rebuild a")
		Check(slices.Equal(side('+'), b), "kept and added lines don't rebuild b")
	})
	RunTests()
}
