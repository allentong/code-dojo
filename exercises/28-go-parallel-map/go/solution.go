package main

import (
	"context"
	"sync"
)

func ParallelMap[T, R any](ctx context.Context, inputs []T, workers int, fn func(context.Context, T) (R, error)) ([]R, error) {
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()

	var (
		results  = make([]R, len(inputs))
		wg       sync.WaitGroup
		errOnce  sync.Once
		firstErr error
	)
	jobs := make(chan int)
	for range min(workers, len(inputs)) {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := range jobs {
				// After a failure or cancellation, start nothing new.
				if ctx.Err() != nil {
					return
				}
				r, err := fn(ctx, inputs[i])
				if err != nil {
					errOnce.Do(func() {
						firstErr = err
						cancel()
					})
					return
				}
				results[i] = r // each index has exactly one writer
			}
		}()
	}

	// Workers only stop early once ctx is cancelled, so this never blocks forever.
feed:
	for i := range inputs {
		select {
		case jobs <- i:
		case <-ctx.Done():
			break feed
		}
	}
	close(jobs)
	wg.Wait()

	if firstErr != nil {
		return nil, firstErr
	}
	// Without a failed call, ctx is only done if the caller cancelled it.
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	return results, nil
}
