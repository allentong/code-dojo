package main

import "fmt"

func s(ts int64, stack ...string) Sample { return Sample{Ts: ts, Stack: stack} }
func start(ts int64, name string) Event  { return Event{Kind: Start, Ts: ts, Name: name} }
func end(ts int64, name string) Event    { return Event{Kind: End, Ts: ts, Name: name} }

// bigProfile is a random walk over call stacks: each sample pops 0 to 2 frames
// and pushes 0 to 2.
func bigProfile(n int) []Sample {
	state := int64(1)
	next := func() int64 {
		state = state * 48271 % 2147483647
		return state
	}
	stack := []string{"main"}
	samples := make([]Sample, 0, n)
	ts := int64(0)
	for range n {
		for pops := next() % 3; pops > 0 && len(stack) > 1; pops-- {
			stack = stack[:len(stack)-1]
		}
		for pushes := next() % 3; pushes > 0 && len(stack) < 12; pushes-- {
			stack = append(stack, fmt.Sprintf("fn%d", next()%50))
		}
		ts += 1 + next()%20
		samples = append(samples, Sample{Ts: ts, Stack: append([]string(nil), stack...)})
	}
	return samples
}

func main() {
	Test("L1 no samples give no events", func() { Equal(ToEvents(nil), []Event{}) })
	Test("L1 one sample starts and ends its frames", func() {
		Equal(ToEvents([]Sample{s(5, "main", "a")}), []Event{start(5, "main"), start(5, "a"), end(5, "a"), end(5, "main")})
	})
	Test("L1 a deeper call starts only the new frame", func() {
		Equal(ToEvents([]Sample{s(0, "main"), s(5, "main", "a"), s(9, "main")}),
			[]Event{start(0, "main"), start(5, "a"), end(9, "a"), end(9, "main")})
	})
	Test("L1 a sibling call ends one frame and starts the other", func() {
		Equal(ToEvents([]Sample{s(0, "main", "a"), s(4, "main", "b")}),
			[]Event{start(0, "main"), start(0, "a"), end(4, "a"), start(4, "b"), end(4, "b"), end(4, "main")})
	})
	Test("L1 ends go innermost first, starts outermost first", func() {
		Equal(ToEvents([]Sample{s(1, "main", "a", "b", "c"), s(2, "main", "x", "y")}), []Event{
			start(1, "main"), start(1, "a"), start(1, "b"), start(1, "c"),
			end(2, "c"), end(2, "b"), end(2, "a"), start(2, "x"), start(2, "y"),
			end(2, "y"), end(2, "x"), end(2, "main"),
		})
	})
	Test("L1 matching stops at the first different frame", func() {
		Equal(ToEvents([]Sample{s(0, "main", "a", "c"), s(3, "main", "b", "c")}), []Event{
			start(0, "main"), start(0, "a"), start(0, "c"),
			end(3, "c"), end(3, "a"), start(3, "b"), start(3, "c"),
			end(3, "c"), end(3, "b"), end(3, "main"),
		})
	})
	Test("L1 the same name at another depth is a new frame", func() {
		Equal(ToEvents([]Sample{s(0, "main", "a"), s(1, "a")}),
			[]Event{start(0, "main"), start(0, "a"), end(1, "a"), end(1, "main"), start(1, "a"), end(1, "a")})
	})
	Test("L1 recursion makes separate frames", func() {
		Equal(ToEvents([]Sample{s(0, "main", "f"), s(2, "main", "f", "f"), s(4, "main", "f", "f", "f"), s(6, "main", "f")}),
			[]Event{
				start(0, "main"), start(0, "f"), start(2, "f"), start(4, "f"),
				end(6, "f"), end(6, "f"), end(6, "f"), end(6, "main"),
			})
	})
	Test("L1 an empty stack ends every frame", func() {
		Equal(ToEvents([]Sample{s(0, "main", "a"), s(3), s(7, "main")}),
			[]Event{start(0, "main"), start(0, "a"), end(3, "a"), end(3, "main"), start(7, "main"), end(7, "main")})
	})
	Test("L1 an unchanged stack adds no events", func() {
		Equal(ToEvents([]Sample{s(0, "main"), s(1, "main"), s(2, "main")}), []Event{start(0, "main"), end(2, "main")})
	})
	Test("L1 a profile that ends idle has nothing left to end", func() {
		Equal(ToEvents([]Sample{s(0, "main"), s(5)}), []Event{start(0, "main"), end(5, "main")})
	})

	Test("L2 no samples give no lines", func() { Equal(Folded(nil), []string{}) })
	Test("L2 counts samples with exactly the same stack", func() {
		Equal(Folded([]Sample{s(0, "main", "a"), s(1, "main"), s(2, "main", "a"), s(3, "main", "a", "b")}),
			[]string{"main 1", "main;a 2", "main;a;b 1"})
	})
	Test("L2 lines are sorted by stack text", func() {
		Equal(Folded([]Sample{s(0, "main", "parse"), s(1, "main", "eval"), s(2, "main"), s(3, "main", "eval", "add")}),
			[]string{"main 1", "main;eval 1", "main;eval;add 1", "main;parse 1"})
	})
	Test("L2 sorting uses character codes", func() {
		Equal(Folded([]Sample{s(0, "main", "zip"), s(1, "main", "Zip"), s(2, "main", "_init")}),
			[]string{"main;Zip 1", "main;_init 1", "main;zip 1"})
	})
	Test("L2 empty stacks are left out", func() {
		Equal(Folded([]Sample{s(0), s(1, "main"), s(2)}), []string{"main 1"})
		Equal(Folded([]Sample{s(0), s(1)}), []string{})
	})
	Test("L2 the order of frames matters", func() {
		Equal(Folded([]Sample{s(0, "main", "a", "b"), s(1, "main", "b", "a"), s(2, "main", "a", "b")}),
			[]string{"main;a;b 2", "main;b;a 1"})
	})
	Test("L2 recursive frames are all kept", func() {
		Equal(Folded([]Sample{s(0, "main", "f", "f"), s(1, "main", "f"), s(2, "main", "f", "f")}),
			[]string{"main;f 1", "main;f;f 2"})
	})

	Test("L3 no samples give no lines", func() { Equal(Hottest(nil, 3), []string{}) })
	Test("L3 a sample's time goes to its innermost frame", func() {
		Equal(Hottest([]Sample{s(0, "main", "a"), s(10, "main", "b"), s(15, "main", "a"), s(40, "main")}, 5),
			[]string{"a 35", "b 5"})
	})
	Test("L3 the last sample lasts zero", func() {
		Equal(Hottest([]Sample{s(0, "main"), s(7, "main", "z")}, 5), []string{"main 7"})
	})
	Test("L3 callers get only their own samples", func() {
		Equal(Hottest([]Sample{s(0, "main", "a", "b"), s(10, "main", "a"), s(30, "main"), s(31, "main")}, 5),
			[]string{"a 20", "b 10", "main 1"})
	})
	Test("L3 ties go to the name that sorts first", func() {
		Equal(Hottest([]Sample{s(0, "main", "b"), s(10, "main", "a"), s(20, "main", "c"), s(25, "main")}, 5),
			[]string{"a 10", "b 10", "c 5"})
	})
	Test("L3 at most k lines", func() {
		samples := []Sample{s(0, "main", "b"), s(10, "main", "a"), s(20, "main", "c"), s(25, "main")}
		EqualMsg("k = 2", Hottest(samples, 2), []string{"a 10", "b 10"})
		EqualMsg("k = 0", Hottest(samples, 0), []string{})
		EqualMsg("k = 100", Hottest(samples, 100), []string{"a 10", "b 10", "c 5"})
	})
	Test("L3 idle samples count for nobody", func() {
		Equal(Hottest([]Sample{s(0), s(100, "main"), s(130), s(1000, "main")}, 5), []string{"main 30"})
	})
	Test("L3 recursion counts each sample once", func() {
		Equal(Hottest([]Sample{s(0, "main", "f", "f"), s(4, "main", "f"), s(10, "main")}, 5), []string{"f 10"})
	})
	Test("L3 totals can pass 2^31", func() {
		Equal(Hottest([]Sample{s(0, "main", "load"), s(3_000_000_000, "main", "load"), s(6_000_000_000, "main")}, 5),
			[]string{"load 6000000000"})
	})

	Test("100,000 samples through all three levels within 2 seconds", func() {
		samples := bigProfile(100_000)
		var events []Event
		var lines, top []string
		Within(2000, "ToEvents, Folded and Hottest", func() {
			events = ToEvents(samples)
			lines = Folded(samples)
			top = Hottest(samples, 3)
		})
		EqualMsg("number of events", len(events), 186_764)
		EqualMsg("last event", events[len(events)-1], end(samples[len(samples)-1].Ts, "main"))
		EqualMsg("number of folded lines", len(lines), 63_917)
		EqualMsg("first and last folded lines", []string{lines[0], lines[len(lines)-1]}, []string{"main 3692", "main;fn9;fn9;fn5 1"})
		EqualMsg("top 3", top, []string{"main 39026", "fn29 21312", "fn14 21211"})
	})
	RunTests()
}
