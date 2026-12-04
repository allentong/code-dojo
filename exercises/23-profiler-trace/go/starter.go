package main

// Sample is the call stack at time Ts, outermost frame first.
type Sample struct {
	Ts    int64
	Stack []string
}

// Kind says whether an event starts or ends a frame.
type Kind string

const (
	Start Kind = "start"
	End   Kind = "end"
)

// Event is a function frame starting or ending at time Ts.
type Event struct {
	Kind Kind
	Ts   int64
	Name string
}

// ToEvents is level 1: start and end events from consecutive stacks.
func ToEvents(samples []Sample) []Event {
	panic("TODO: implement ToEvents")
}

// Folded is level 2: "main;a;b 3" lines, one per distinct non-empty stack,
// sorted by stack text.
func Folded(samples []Sample) []string {
	panic("TODO: implement Folded")
}

// Hottest is level 3: "name total" lines by self time, largest first, ties by
// name, at most k.
func Hottest(samples []Sample, k int) []string {
	panic("TODO: implement Hottest")
}
