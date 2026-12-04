package main

import (
	"cmp"
	"fmt"
	"slices"
	"strings"
)

type Sample struct {
	Ts    int64
	Stack []string
}

type Kind string

const (
	Start Kind = "start"
	End   Kind = "end"
)

type Event struct {
	Kind Kind
	Ts   int64
	Name string
}

func ToEvents(samples []Sample) []Event {
	var events []Event
	var open []string
	for _, s := range samples {
		events = switchStack(events, open, s.Stack, s.Ts)
		open = s.Stack
	}
	if len(samples) > 0 {
		events = switchStack(events, open, nil, samples[len(samples)-1].Ts)
	}
	return events
}

// switchStack appends the events that turn the from stack into the to stack.
func switchStack(events []Event, from, to []string, ts int64) []Event {
	common := 0
	for common < len(from) && common < len(to) && from[common] == to[common] {
		common++
	}
	for i := len(from) - 1; i >= common; i-- {
		events = append(events, Event{End, ts, from[i]})
	}
	for _, name := range to[common:] {
		events = append(events, Event{Start, ts, name})
	}
	return events
}

func Folded(samples []Sample) []string {
	counts := make(map[string]int)
	for _, s := range samples {
		if len(s.Stack) > 0 {
			counts[strings.Join(s.Stack, ";")]++
		}
	}
	stacks := make([]string, 0, len(counts))
	for stack := range counts {
		stacks = append(stacks, stack)
	}
	slices.Sort(stacks) // byte order
	lines := make([]string, len(stacks))
	for i, stack := range stacks {
		lines[i] = fmt.Sprintf("%s %d", stack, counts[stack])
	}
	return lines
}

func Hottest(samples []Sample, k int) []string {
	self := make(map[string]int64)
	for i := 0; i+1 < len(samples); i++ {
		if stack := samples[i].Stack; len(stack) > 0 {
			self[stack[len(stack)-1]] += samples[i+1].Ts - samples[i].Ts
		}
	}
	type entry struct {
		name  string
		total int64
	}
	ranked := make([]entry, 0, len(self))
	for name, total := range self {
		ranked = append(ranked, entry{name, total})
	}
	slices.SortFunc(ranked, func(a, b entry) int {
		if c := cmp.Compare(b.total, a.total); c != 0 {
			return c
		}
		return cmp.Compare(a.name, b.name)
	})
	lines := make([]string, 0, min(k, len(ranked)))
	for _, e := range ranked[:min(k, len(ranked))] {
		lines = append(lines, fmt.Sprintf("%s %d", e.name, e.total))
	}
	return lines
}
