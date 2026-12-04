# Menu bundles

A food ordering app builds set menus from its dishes and reads voice orders typed without spaces. Write three small searches that list every answer.

## Bundles

`bundles(prices, budget)` returns every combination of prices whose total is exactly `budget`. Each price can be used any number of times.

- Prices are distinct positive integers, in any order. `budget` is 0 or more.
- List each bundle once, with its prices in ascending order. Sort the bundles lexicographically.
- If no bundle fits, return an empty list. If `budget` is 0, return one empty bundle, `[[]]`.

```
bundles([2, 3, 6, 7], 7)  ->  [[2, 2, 3], [7]]
bundles([5, 2, 3], 8)     ->  [[2, 2, 2, 2], [2, 3, 3], [3, 5]]
bundles([4, 6], 5)        ->  []
```

## Orderings

`orderings(items)` returns every ordering of `items`, which are distinct strings. Sort the orderings lexicographically, comparing element by element. No items gives one empty ordering, `[[]]`.

```
orderings(["pizza", "noodles", "curry"])  ->
  [curry, noodles, pizza], [curry, pizza, noodles], [noodles, curry, pizza],
  [noodles, pizza, curry], [pizza, curry, noodles], [pizza, noodles, curry]
```

## Split a phrase

`splitPhrase(text, words)` returns every way to cut `text` into words from the dictionary `words`. A word can be used any number of times. Join each result's words with single spaces, and sort the results.

- `text` has at least one letter. Text and words are lowercase `a` to `z`. Dictionary words are distinct and not empty.

```
splitPhrase("catsanddog", [cat, cats, and, sand, dog])  ->  ["cat sand dog", "cats and dog"]
splitPhrase("catsandog",  [cat, cats, and, sand, dog])  ->  []
```

One test splits 40 `a`s followed by a `b` with the words `a`, `aa`, `aaa` and `aaaa`. There is no answer, but a plain search tries billions of ways to cut up the `a`s before it finds that out. Remember the positions whose remaining text can't be split, and it finishes at once.
