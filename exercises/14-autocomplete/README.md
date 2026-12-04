# Autocomplete

A chat app suggests `@mentions` and slash commands as you type: after `@li` it offers `linda`, `lin` and `linus`, best match first. Build the store behind those suggestions.

`Autocomplete` holds words, each with an integer score.

- `add(word, score)` stores a word. Words are non-empty and use only lowercase `a` to `z`. Adding a word that is already stored replaces its score.
- `remove(word)` deletes a stored word and returns true. It returns false if the word isn't stored, including when it is only a prefix of stored words.
- `countPrefix(prefix)` returns how many stored words start with `prefix`. A word counts as starting with itself, and the empty prefix counts every word.
- `complete(prefix, k)` returns up to `k` stored words that start with `prefix`, highest score first, with ties in alphabetical order. `k` is 0 or more.

Scores can be zero or negative.

```
add("linus", 4); add("lin", 7); add("linda", 9); add("lisa", 1); add("grace", 8)

complete("li", 10)   ->  ["linda", "lin", "linus", "lisa"]
complete("lin", 2)   ->  ["linda", "lin"]
complete("", 2)      ->  ["linda", "grace"]
countPrefix("lin")   ->  3
countPrefix("")      ->  5

add("lisa", 20)      // replaces the score
complete("li", 2)    ->  ["lisa", "linda"]
remove("lin")        ->  true
remove("lin")        ->  false
countPrefix("lin")   ->  2
```

Use a trie. Each node keeps its children by letter and, if a stored word ends there, that word's score. `countPrefix` should take time proportional to the prefix length, not to the number of matching words, so keep a count of stored words in every node.

The last test adds 100,000 words, then makes 10,000 `remove`, 10,000 `complete` and 10,000 `countPrefix` calls with short prefixes. Checking every stored word on each query won't finish in time.
