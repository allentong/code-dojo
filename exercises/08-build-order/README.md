# Build order

You get a list of tasks and a list of dependencies. A dependency `(a, b)` means `a` must run before `b`. Return an order that runs every task once and respects every dependency.

Several orders can be valid, so the tests expect one specific order. A task is ready once all its prerequisites have run. Whenever more than one task is ready, run the alphabetically smallest first.

If some tasks can never run because of a cycle, return an error that lists every task that couldn't be scheduled, sorted alphabetically. That includes tasks that only wait on a cycle without being part of it.

```
tasks: a b c d
deps:  (a,b) (a,c) (b,d) (c,d)
->     [a, b, c, d]

tasks: c b a
deps:  (c,a)
->     [b, c, a]       b and c are both ready at the start; b is smaller

tasks: a b c d
deps:  (a,b) (b,c) (c,b) (c,d)
->     error: [b, c, d]
```

Every task named in a dependency is in the task list. The same dependency can appear more than once.
