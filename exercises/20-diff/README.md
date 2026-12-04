# Diff and fuzzy match

A search box should still find "kitten" when someone types "sittin", and a code review tool shows which lines changed between two versions of a file. Both come from the same idea: a table of answers for every pair of prefixes (or suffixes) of two sequences.

Write two functions.

## Edit distance

`editDistance(a, b)` returns the Levenshtein distance: the fewest single-character edits that turn `a` into `b`. An edit inserts one character, deletes one, or replaces one with another. Each costs 1.

| a | b | Distance | Why |
|---|---|---|---|
| `"kitten"` | `"sitting"` | 3 | k to s, e to i, insert g |
| `"flaw"` | `"lawn"` | 2 | delete f, insert n |
| `""` | `"abc"` | 3 | three inserts |
| `"Ada"` | `"ada"` | 1 | case matters |

Strings are ASCII. One test compares two 2,000-character strings (1,000 in Python) within 2 seconds. A table of 2,000 x 2,000 cells is fine; trying every sequence of edits is not.

## Line diff

`diffLines(a, b)` gets two files as lists of lines and returns a diff. Every output line is an input line with a two-character prefix:

- `"  "` (two spaces): the line is in both files and is kept
- `"- "`: the line is only in `a`
- `"+ "`: the line is only in `b`

Many diffs are equally short, so follow this rule exactly to get the one the tests expect:

1. Let `lcs[i][j]` be the length of the longest common subsequence of `a[i..]` and `b[j..]` (the lines from index `i` and `j` to the end). It is 0 when either side is empty.
2. Start at `i = 0`, `j = 0`. While both files have lines left:
   - if `a[i] == b[j]`, emit `"  " + a[i]` and advance both
   - else if `lcs[i + 1][j] >= lcs[i][j + 1]`, emit `"- " + a[i]` and advance `i`
   - else emit `"+ " + b[j]` and advance `j`
3. Then emit the rest of `a` with `"- "`, then the rest of `b` with `"+ "`.

Lines are compared exactly, spaces included.

```
a: host = example.com      b: host = example.com
   port = 8080                port = 9090
   debug = false              debug = false
                              timeout = 30

diff:
  "  host = example.com"
  "- port = 8080"
  "+ port = 9090"
  "  debug = false"
  "+ timeout = 30"
```

Files have at most a few thousand lines. One test diffs two 1,000-line files within 2 seconds.
