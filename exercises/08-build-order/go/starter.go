package main

import "strings"

// CycleError lists every task that could not be scheduled, sorted
// alphabetically. The tests use this type, keep it.
type CycleError struct {
	Blocked []string
}

func (e *CycleError) Error() string {
	return "cycle among: " + strings.Join(e.Blocked, ", ")
}

// BuildOrder returns the tasks in an order that respects every dependency.
// A dependency {a, b} means a runs before b. Whenever several tasks are
// ready, the alphabetically smallest runs first. If a cycle leaves tasks
// unschedulable, it returns a nil slice and a *CycleError.
func BuildOrder(tasks []string, deps [][2]string) ([]string, error) {
	panic("TODO: implement BuildOrder")
}
