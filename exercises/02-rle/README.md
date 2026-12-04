# Run-length encoding

Write two functions.

`encode` replaces each run of the same character with the run's length followed by the character:

| Input | Output |
|---|---|
| `"aaabccdddd"` | `"3a1b2c4d"` |
| `"abc"` | `"1a1b1c"` |
| `"aaaaaaaaaaaab"` | `"12a1b"` (counts can have several digits) |
| `""` | `""` |

`decode` reverses it: `"3a1b2c4d"` becomes `"aaabccdddd"` and `"10x"` becomes ten `x`s.

- `encode` gets ASCII text with no digits. Spaces and punctuation are ordinary characters.
- `decode` only gets valid encodings. Every character has a count of 1 or more in front of it.

One test encodes and decodes 200,000 characters within 2 seconds (800,000 within half a second in Python), so build strings in linear time.
