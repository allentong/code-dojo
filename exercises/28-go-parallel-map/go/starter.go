package main

import "context"

// ParallelMap returns fn applied to every input, in input order, with at most
// workers calls running at once. On the first error it cancels the context
// passed to the other calls, starts no new ones, and returns that error with
// nil results. If ctx is cancelled it returns ctx.Err() promptly. It returns
// only after every goroutine it started has finished.
func ParallelMap[T, R any](ctx context.Context, inputs []T, workers int, fn func(context.Context, T) (R, error)) ([]R, error) {
	panic("TODO: implement ParallelMap")
}
