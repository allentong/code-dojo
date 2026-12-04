package main

import (
	"errors"
	"fmt"
	"slices"
)

func main() {
	// order expects success and returns the build order.
	order := func(tasks []string, deps [][2]string) []string {
		got, err := BuildOrder(tasks, deps)
		Check(err == nil, "expected no error, got %v", err)
		return got
	}
	// blocked expects a cycle: a nil order and a *CycleError.
	blocked := func(tasks []string, deps [][2]string) *CycleError {
		got, err := BuildOrder(tasks, deps)
		Check(got == nil, "expected a nil order on a cycle, got %v", got)
		var ce *CycleError
		Check(errors.As(err, &ce), "expected a *CycleError, got %#v", err)
		return ce
	}

	Test("no tasks", func() { Equal(order(nil, nil), []string{}) })
	Test("no dependencies runs alphabetically", func() {
		Equal(order([]string{"c", "a", "b"}, nil), []string{"a", "b", "c"})
	})
	Test("a chain runs in dependency order", func() {
		Equal(order([]string{"c", "b", "a"}, [][2]string{{"c", "b"}, {"b", "a"}}), []string{"c", "b", "a"})
	})
	Test("diamond", func() {
		deps := [][2]string{{"a", "b"}, {"a", "c"}, {"b", "d"}, {"c", "d"}}
		Equal(order([]string{"d", "c", "b", "a"}, deps), []string{"a", "b", "c", "d"})
	})
	Test("the smallest ready task runs first", func() {
		Equal(order([]string{"c", "b", "a"}, [][2]string{{"c", "a"}}), []string{"b", "c", "a"})
	})
	Test("the ready set changes as tasks finish", func() {
		deps := [][2]string{{"y", "a"}, {"x", "b"}}
		Equal(order([]string{"x", "y", "a", "b"}, deps), []string{"x", "b", "y", "a"})
	})
	Test("two-task cycle", func() {
		ce := blocked([]string{"a", "b"}, [][2]string{{"a", "b"}, {"b", "a"}})
		Equal(ce.Blocked, []string{"a", "b"})
		Equal(ce.Error(), "cycle among: a, b")
	})
	Test("a task that depends on itself", func() {
		Equal(blocked([]string{"a", "b"}, [][2]string{{"a", "a"}}).Blocked, []string{"a"})
	})
	Test("a cycle also blocks the tasks after it", func() {
		deps := [][2]string{{"a", "b"}, {"b", "c"}, {"c", "b"}, {"c", "d"}}
		Equal(blocked([]string{"a", "b", "c", "d"}, deps).Blocked, []string{"b", "c", "d"})
	})
	Test("duplicate dependencies", func() {
		Equal(order([]string{"a", "b"}, [][2]string{{"a", "b"}, {"a", "b"}}), []string{"a", "b"})
	})
	Test("1,000-task chain", func() {
		tasks := make([]string, 1000)
		for i := range tasks {
			tasks[i] = fmt.Sprintf("t%04d", i)
		}
		var deps [][2]string
		for i := len(tasks) - 2; i >= 0; i-- {
			deps = append(deps, [2]string{tasks[i], tasks[i+1]})
		}
		shuffled := slices.Clone(tasks)
		slices.Reverse(shuffled)
		Equal(order(shuffled, deps), tasks)
	})
	RunTests()
}
