# Bounded parallel map (Go)

Write a generic helper that applies a function to every input, with at most `workers` calls running at once.

```go
func ParallelMap[T, R any](
    ctx context.Context,
    inputs []T,
    workers int,
    fn func(context.Context, T) (R, error),
) ([]R, error)
```

- Return results in input order. `out[i]` is the result of `fn(ctx, inputs[i])`.
- At most `workers` calls to `fn` run at the same time. `workers` is at least 1.
- When a call fails, cancel the context passed to the other calls, stop starting new ones, and return the first error. The result slice is `nil` in that case.
- When the caller's `ctx` is cancelled, return `nil` and `ctx.Err()` promptly.
- Return only after every goroutine you started has finished. No leaks.
- Empty input returns an empty result and no error.

The tests measure concurrency and timing, so a sequential loop fails some of them.
