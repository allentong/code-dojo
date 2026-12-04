import { eq, run, test, within } from "./dojo.js";
import { folded, hottest, type Sample, toEvents, type TraceEvent } from "./solution.js";

const s = (ts: number, ...stack: string[]): Sample => ({ ts, stack });
const start = (ts: number, name: string): TraceEvent => ({ kind: "start", ts, name });
const end = (ts: number, name: string): TraceEvent => ({ kind: "end", ts, name });

// A random walk over call stacks: each sample pops 0 to 2 frames and pushes 0 to 2.
function bigProfile(n: number): Sample[] {
  let state = 1;
  const next = () => (state = (state * 48271) % 2147483647);
  const stack = ["main"];
  const samples: Sample[] = [];
  let ts = 0;
  for (let i = 0; i < n; i++) {
    for (let pops = next() % 3; pops > 0 && stack.length > 1; pops--) stack.pop();
    for (let pushes = next() % 3; pushes > 0 && stack.length < 12; pushes--) stack.push(`fn${next() % 50}`);
    ts += 1 + (next() % 20);
    samples.push({ ts, stack: [...stack] });
  }
  return samples;
}

test("L1 no samples give no events", () => eq(toEvents([]), []));
test("L1 one sample starts and ends its frames", () => {
  eq(toEvents([s(5, "main", "a")]), [start(5, "main"), start(5, "a"), end(5, "a"), end(5, "main")]);
});
test("L1 a deeper call starts only the new frame", () => {
  eq(toEvents([s(0, "main"), s(5, "main", "a"), s(9, "main")]), [
    start(0, "main"),
    start(5, "a"),
    end(9, "a"),
    end(9, "main"),
  ]);
});
test("L1 a sibling call ends one frame and starts the other", () => {
  eq(toEvents([s(0, "main", "a"), s(4, "main", "b")]), [
    start(0, "main"),
    start(0, "a"),
    end(4, "a"),
    start(4, "b"),
    end(4, "b"),
    end(4, "main"),
  ]);
});
test("L1 ends go innermost first, starts outermost first", () => {
  eq(toEvents([s(1, "main", "a", "b", "c"), s(2, "main", "x", "y")]), [
    start(1, "main"),
    start(1, "a"),
    start(1, "b"),
    start(1, "c"),
    end(2, "c"),
    end(2, "b"),
    end(2, "a"),
    start(2, "x"),
    start(2, "y"),
    end(2, "y"),
    end(2, "x"),
    end(2, "main"),
  ]);
});
test("L1 matching stops at the first different frame", () => {
  eq(toEvents([s(0, "main", "a", "c"), s(3, "main", "b", "c")]), [
    start(0, "main"),
    start(0, "a"),
    start(0, "c"),
    end(3, "c"),
    end(3, "a"),
    start(3, "b"),
    start(3, "c"),
    end(3, "c"),
    end(3, "b"),
    end(3, "main"),
  ]);
});
test("L1 the same name at another depth is a new frame", () => {
  eq(toEvents([s(0, "main", "a"), s(1, "a")]), [
    start(0, "main"),
    start(0, "a"),
    end(1, "a"),
    end(1, "main"),
    start(1, "a"),
    end(1, "a"),
  ]);
});
test("L1 recursion makes separate frames", () => {
  eq(toEvents([s(0, "main", "f"), s(2, "main", "f", "f"), s(4, "main", "f", "f", "f"), s(6, "main", "f")]), [
    start(0, "main"),
    start(0, "f"),
    start(2, "f"),
    start(4, "f"),
    end(6, "f"),
    end(6, "f"),
    end(6, "f"),
    end(6, "main"),
  ]);
});
test("L1 an empty stack ends every frame", () => {
  eq(toEvents([s(0, "main", "a"), s(3), s(7, "main")]), [
    start(0, "main"),
    start(0, "a"),
    end(3, "a"),
    end(3, "main"),
    start(7, "main"),
    end(7, "main"),
  ]);
});
test("L1 an unchanged stack adds no events", () => {
  eq(toEvents([s(0, "main"), s(1, "main"), s(2, "main")]), [start(0, "main"), end(2, "main")]);
});
test("L1 a profile that ends idle has nothing left to end", () => {
  eq(toEvents([s(0, "main"), s(5)]), [start(0, "main"), end(5, "main")]);
});

test("L2 no samples give no lines", () => eq(folded([]), []));
test("L2 counts samples with exactly the same stack", () => {
  eq(folded([s(0, "main", "a"), s(1, "main"), s(2, "main", "a"), s(3, "main", "a", "b")]), [
    "main 1",
    "main;a 2",
    "main;a;b 1",
  ]);
});
test("L2 lines are sorted by stack text", () => {
  eq(folded([s(0, "main", "parse"), s(1, "main", "eval"), s(2, "main"), s(3, "main", "eval", "add")]), [
    "main 1",
    "main;eval 1",
    "main;eval;add 1",
    "main;parse 1",
  ]);
});
test("L2 sorting uses character codes", () => {
  eq(folded([s(0, "main", "zip"), s(1, "main", "Zip"), s(2, "main", "_init")]), [
    "main;Zip 1",
    "main;_init 1",
    "main;zip 1",
  ]);
});
test("L2 empty stacks are left out", () => {
  eq(folded([s(0), s(1, "main"), s(2)]), ["main 1"]);
  eq(folded([s(0), s(1)]), []);
});
test("L2 the order of frames matters", () => {
  eq(folded([s(0, "main", "a", "b"), s(1, "main", "b", "a"), s(2, "main", "a", "b")]), ["main;a;b 2", "main;b;a 1"]);
});
test("L2 recursive frames are all kept", () => {
  eq(folded([s(0, "main", "f", "f"), s(1, "main", "f"), s(2, "main", "f", "f")]), ["main;f 1", "main;f;f 2"]);
});

test("L3 no samples give no lines", () => eq(hottest([], 3), []));
test("L3 a sample's time goes to its innermost frame", () => {
  eq(hottest([s(0, "main", "a"), s(10, "main", "b"), s(15, "main", "a"), s(40, "main")], 5), ["a 35", "b 5"]);
});
test("L3 the last sample lasts zero", () => {
  eq(hottest([s(0, "main"), s(7, "main", "z")], 5), ["main 7"]);
});
test("L3 callers get only their own samples", () => {
  eq(hottest([s(0, "main", "a", "b"), s(10, "main", "a"), s(30, "main"), s(31, "main")], 5), [
    "a 20",
    "b 10",
    "main 1",
  ]);
});
test("L3 ties go to the name that sorts first", () => {
  eq(hottest([s(0, "main", "b"), s(10, "main", "a"), s(20, "main", "c"), s(25, "main")], 5), ["a 10", "b 10", "c 5"]);
});
test("L3 at most k lines", () => {
  const samples = [s(0, "main", "b"), s(10, "main", "a"), s(20, "main", "c"), s(25, "main")];
  eq(hottest(samples, 2), ["a 10", "b 10"], "k = 2");
  eq(hottest(samples, 0), [], "k = 0");
  eq(hottest(samples, 100), ["a 10", "b 10", "c 5"], "k = 100");
});
test("L3 idle samples count for nobody", () => {
  eq(hottest([s(0), s(100, "main"), s(130), s(1000, "main")], 5), ["main 30"]);
});
test("L3 recursion counts each sample once", () => {
  eq(hottest([s(0, "main", "f", "f"), s(4, "main", "f"), s(10, "main")], 5), ["f 10"]);
});
test("L3 totals can pass 2^31", () => {
  eq(hottest([s(0, "main", "load"), s(3_000_000_000, "main", "load"), s(6_000_000_000, "main")], 5), [
    "load 6000000000",
  ]);
});

test("100,000 samples through all three levels within 2 seconds", () => {
  const samples = bigProfile(100_000);
  const { events, lines, top } = within(2000, "toEvents, folded and hottest", () => ({
    events: toEvents(samples),
    lines: folded(samples),
    top: hottest(samples, 3),
  }));
  eq(events.length, 186_764, "number of events");
  eq(events.at(-1), end(samples[samples.length - 1].ts, "main"), "last event");
  eq(lines.length, 63_917, "number of folded lines");
  eq([lines[0], lines[lines.length - 1]], ["main 3692", "main;fn9;fn9;fn5 1"], "first and last folded lines");
  eq(top, ["main 39026", "fn29 21312", "fn14 21211"], "top 3");
});

await run();
