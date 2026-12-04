# Balanced brackets

Return true when every bracket in a string is closed by the matching bracket, in the right order.

- The brackets are `()`, `[]` and `{}`.
- Ignore every other character.
- The empty string is balanced.

| Input | Result | Why |
|---|---|---|
| `"([]{})"` | true | |
| `"([)]"` | false | `)` tries to close `[` |
| `"((("` | false | never closed |
| `")("` | false | closes before anything opened |
| `"a(b[c]d)e"` | true | letters are ignored |

One test nests 100,000 brackets, so do it in a single pass without recursion.
