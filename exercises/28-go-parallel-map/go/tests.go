package main

import (
	"context"
	"errors"
	"fmt"
	"runtime"
	"sync/atomic"
	"time"
)

func main() {
	errBoom := errors.New("boom")
	type ctxKey struct{}

	// waitOrCancel stands in for a slow call that honours cancellation: it
	// waits for d, or returns ctx.Err() as soon as ctx is cancelled.
	waitOrCancel := func(ctx context.Context, d time.Duration) error {
		timer := time.NewTimer(d)
		defer timer.Stop()
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-timer.C:
			return nil
		}
	}
	upTo := func(n int) []int {
		xs := make([]int, n)
		for i := range xs {
			xs[i] = i
		}
		return xs
	}

	Test("empty input returns an empty result and never calls fn", func() {
		var calls atomic.Int32
		out, err := ParallelMap(context.Background(), []int{}, 4, func(ctx context.Context, n int) (int, error) {
			calls.Add(1)
			return n, nil
		})
		Check(err == nil, "expected no error, got %v", err)
		Equal(len(out), 0)
		EqualMsg("calls to fn", calls.Load(), int32(0))
	})

	Test("results come back in input order", func() {
		want := make([]string, 20)
		for i := range want {
			want[i] = fmt.Sprintf("#%d", i*i)
		}
		out, err := ParallelMap(context.Background(), upTo(20), 4, func(ctx context.Context, n int) (string, error) {
			time.Sleep(time.Duration(n*7%5) * time.Millisecond) // later inputs often finish first
			return fmt.Sprintf("#%d", n*n), nil
		})
		Check(err == nil, "expected no error, got %v", err)
		Equal(out, want)
	})

	Test("never more than workers calls at once, and that many are used", func() {
		var inFlight, peak atomic.Int32
		_, err := ParallelMap(context.Background(), upTo(30), 3, func(ctx context.Context, n int) (int, error) {
			now := inFlight.Add(1)
			defer inFlight.Add(-1)
			for {
				p := peak.Load()
				if now <= p || peak.CompareAndSwap(p, now) {
					break
				}
			}
			time.Sleep(5 * time.Millisecond)
			return n, nil
		})
		Check(err == nil, "expected no error, got %v", err)
		EqualMsg("most calls running at once", peak.Load(), int32(3))
	})

	Test("calls run in parallel", func() {
		Within(400, "20 calls of 50 ms with 10 workers", func() {
			_, err := ParallelMap(context.Background(), upTo(20), 10, func(ctx context.Context, n int) (int, error) {
				time.Sleep(50 * time.Millisecond)
				return n, nil
			})
			Check(err == nil, "expected no error, got %v", err)
		})
	})

	Test("more workers than inputs", func() {
		out, err := ParallelMap(context.Background(), []int{1, 2, 3}, 100, func(ctx context.Context, n int) (int, error) {
			return n * 10, nil
		})
		Check(err == nil, "expected no error, got %v", err)
		Equal(out, []int{10, 20, 30})
	})

	Test("the first error is returned and the results are nil", func() {
		out, err := ParallelMap(context.Background(), upTo(10), 3, func(ctx context.Context, n int) (int, error) {
			if n == 5 {
				return 0, fmt.Errorf("input %d: %w", n, errBoom)
			}
			return n, nil
		})
		Check(errors.Is(err, errBoom), "expected an error wrapping errBoom, got %v", err)
		Check(out == nil, "expected nil results, got %v", out)
	})

	Test("an error cancels the other calls", func() {
		var started, sawCancel atomic.Int32
		var err error
		Within(500, "ParallelMap after one call failed", func() {
			_, err = ParallelMap(context.Background(), upTo(4), 4, func(ctx context.Context, n int) (int, error) {
				if n == 0 {
					time.Sleep(20 * time.Millisecond) // give the others time to start
					return 0, errBoom
				}
				started.Add(1)
				if werr := waitOrCancel(ctx, 2*time.Second); werr != nil {
					sawCancel.Add(1)
					return 0, werr
				}
				return n, nil
			})
		})
		Check(errors.Is(err, errBoom), "expected errBoom (the first error), got %v", err)
		EqualMsg("calls that saw their context cancelled", sawCancel.Load(), started.Load())
	})

	Test("no new calls start after an error", func() {
		var calls atomic.Int32
		_, err := ParallelMap(context.Background(), upTo(100), 1, func(ctx context.Context, n int) (int, error) {
			calls.Add(1)
			if n == 0 {
				return 0, errBoom
			}
			return n, nil
		})
		Check(errors.Is(err, errBoom), "expected errBoom, got %v", err)
		Check(calls.Load() <= 2, "fn was called %d times; after the first call failed it should stop", calls.Load())
	})

	Test("cancelling the caller's context returns context.Canceled promptly", func() {
		ctx, cancel := context.WithCancel(context.Background())
		defer cancel()
		time.AfterFunc(50*time.Millisecond, cancel)
		var out []int
		var err error
		Within(500, "ParallelMap after the caller cancelled", func() {
			out, err = ParallelMap(ctx, upTo(8), 2, func(ctx context.Context, n int) (int, error) {
				return n, waitOrCancel(ctx, 2*time.Second)
			})
		})
		Check(errors.Is(err, context.Canceled), "expected context.Canceled, got %v", err)
		Check(out == nil, "expected nil results, got %v", out)

		_, err = ParallelMap(ctx, upTo(3), 2, func(ctx context.Context, n int) (int, error) { return n, nil })
		Check(errors.Is(err, context.Canceled), "with an already-cancelled context: expected context.Canceled, got %v", err)
	})

	Test("fn gets a context derived from the caller's", func() {
		ctx := context.WithValue(context.Background(), ctxKey{}, "request-7")
		out, err := ParallelMap(ctx, upTo(3), 2, func(ctx context.Context, n int) (string, error) {
			v, _ := ctx.Value(ctxKey{}).(string)
			return v, nil
		})
		Check(err == nil, "expected no error, got %v", err)
		Equal(out, []string{"request-7", "request-7", "request-7"})
	})

	Test("no goroutines are left running", func() {
		before := runtime.NumGoroutine()
		inputs := upTo(50)
		for range 5 {
			ParallelMap(context.Background(), inputs, 8, func(ctx context.Context, n int) (int, error) {
				return n, nil
			})
			ParallelMap(context.Background(), inputs, 8, func(ctx context.Context, n int) (int, error) {
				if n == 3 {
					return 0, errBoom
				}
				return n, waitOrCancel(ctx, 5*time.Millisecond)
			})
			ctx, cancel := context.WithTimeout(context.Background(), 10*time.Millisecond)
			ParallelMap(ctx, inputs, 8, func(ctx context.Context, n int) (int, error) {
				return n, waitOrCancel(ctx, time.Second)
			})
			cancel()
		}
		// Give goroutines that already called wg.Done() a moment to exit.
		const slack = 2
		deadline := time.Now().Add(time.Second)
		for runtime.NumGoroutine() > before+slack && time.Now().Before(deadline) {
			time.Sleep(10 * time.Millisecond)
		}
		after := runtime.NumGoroutine()
		Check(after <= before+slack, "%d goroutines were running before and %d are still running after", before, after)
	})

	RunTests()
}
