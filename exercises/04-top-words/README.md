# Top words

Return the `k` most frequent words in a text, with their counts.

- A word is a run of ASCII letters (`a-z`, `A-Z`). Everything else separates words, including digits, apostrophes and hyphens.
- Words are case-insensitive. Report them in lowercase.
- Order by count, highest first. Break ties alphabetically.
- If there are fewer than `k` distinct words, return all of them. `k` is never negative.

```
text = "The cat and the hat. THE END"
k = 2   ->   [("the", 3), ("and", 1)]
```

`and`, `cat`, `end` and `hat` all appear once, so the alphabetical tie-break picks `and`.
