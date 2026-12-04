# Profiler samples to trace events

A sampling profiler wakes up every few milliseconds and records the call stack of the running program. A trace viewer wants something else: an event when a function starts and another when it ends. Turn the samples into those events, then summarize them two more ways.

A sample is a timestamp `ts` and a `stack` of function names, outermost first. `["main", "parse", "readLine"]` means `main` called `parse`, which called `readLine`. Timestamps are strictly increasing. A stack can be empty (the program was idle). Names never contain spaces or `;`.

The starter defines the sample and event types.

## Level 1: trace events

`toEvents(samples)` returns a list of events. An event has a kind (`start` or `end`), a `ts` and a function `name`.

Walk the samples in order and compare each stack with the previous one. The first sample is compared with an empty stack.

1. Frames are matched by position. The common prefix is the longest run of equal names at the same depths, counted from the outermost frame.
2. End the previous stack's frames past the common prefix, innermost first.
3. Then start the new stack's frames past the common prefix, outermost first.
4. All of these events get the new sample's `ts`.

After the last sample, end every frame that is still open, innermost first, at the last sample's `ts`.

Recursion is not special: `["main", "f", "f"]` has two separate `f` frames. A name that sits under a different parent is a new frame, because matching stops at the first difference.

| ts | stack | events |
|---|---|---|
| 0 | `main, a` | start main 0, start a 0 |
| 5 | `main, a, b` | start b 5 |
| 9 | `main, c` | end b 9, end a 9, start c 9 |
| (after the last sample) | | end c 9, end main 9 |

## Level 2: folded stacks

`folded(samples)` returns the input format of a flame graph: one line per distinct non-empty stack, made of the frames joined with `;`, a space, and the number of samples with exactly that stack. Empty stacks are left out.

Sort the lines by the stack text in plain character-code order (so `Z` sorts before `_`, and `_` before `a`), not in locale order.

```
stacks: [main, a]  [main]  [main, a]  [main, a, b]  []
folded: "main 1", "main;a 2", "main;a;b 1"
```

## Level 3: hottest functions

`hottest(samples, k)` ranks functions by self time. Each sample lasts until the next sample's `ts`, and the last sample lasts 0. A sample's duration goes to its innermost frame only. A sample with an empty stack counts for nobody.

Return lines `"name total"`, largest total first, ties broken by name in character-code order, at most `k` lines. Functions with no self time are left out.

| ts | stack | self time |
|---|---|---|
| 0 | `main, a` | a gets 10 |
| 10 | `main, b` | b gets 5 |
| 15 | `main, a` | a gets 25 |
| 40 | `main` | last sample, nothing |

`hottest(samples, 5)` returns `["a 35", "b 5"]`.

## Limits

- Up to 100,000 samples, each with a few dozen frames at most.
- Timestamps are 64-bit, and totals can pass 2^31.
- The last test runs all three functions on 100,000 samples. Append to your event list in place (no copying the whole list per sample) and count with hash maps.
