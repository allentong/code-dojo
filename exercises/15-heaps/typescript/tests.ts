import { eq, run, test, within } from "./dojo.js";
import { type Driver, kClosest, LatencyTracker, type LogEntry, mergeStreams } from "./solution.js";

const entry = (timestampMs: number, message: string): LogEntry => ({ timestampMs, message });
const driver = (id: string, x: number, y: number): Driver => ({ id, x, y });

// Records each value in turn and returns the median after each one.
function medians(values: number[]): number[] {
  const tracker = new LatencyTracker();
  return values.map((v) => {
    tracker.record(v);
    return tracker.median();
  });
}

test("merge: no streams", () => {
  eq(mergeStreams([]), []);
});

test("merge: empty streams are skipped", () => {
  eq(mergeStreams([[], [entry(1, "a")], []]), [entry(1, "a")]);
  eq(mergeStreams([[], []]), []);
});

test("merge: interleaves two streams", () => {
  const a = [entry(1, "a1"), entry(4, "a2"), entry(9, "a3")];
  const b = [entry(2, "b1"), entry(3, "b2"), entry(10, "b3")];
  eq(mergeStreams([a, b]), [
    entry(1, "a1"),
    entry(2, "b1"),
    entry(3, "b2"),
    entry(4, "a2"),
    entry(9, "a3"),
    entry(10, "b3"),
  ]);
});

test("merge: equal timestamps keep stream order", () => {
  const streams = [
    [entry(1, "a1"), entry(5, "a2"), entry(5, "a3")],
    [entry(5, "b1")],
    [entry(2, "c1"), entry(5, "c2")],
  ];
  eq(mergeStreams(streams), [
    entry(1, "a1"),
    entry(2, "c1"),
    entry(5, "a2"),
    entry(5, "a3"),
    entry(5, "b1"),
    entry(5, "c2"),
  ]);
});

test("merge: 64-bit timestamps", () => {
  const a = [entry(1_700_000_000_000, "a1"), entry(1_700_000_000_500, "a2")];
  const b = [entry(1_699_999_999_999, "b1"), entry(1_700_000_000_250, "b2")];
  eq(mergeStreams([a, b]), [
    entry(1_699_999_999_999, "b1"),
    entry(1_700_000_000_000, "a1"),
    entry(1_700_000_000_250, "b2"),
    entry(1_700_000_000_500, "a2"),
  ]);
});

test("merge: 5,000 streams of 40 entries", () => {
  const streams: LogEntry[][] = [];
  for (let s = 0; s < 5000; s++) {
    const message = `s${s}`;
    const stream: LogEntry[] = [];
    for (let j = 0; j < 40; j++) stream.push(entry(j * 1000 + ((s * 7919 + j * 104_729) % 1000), message));
    streams.push(stream);
  }
  // A stable sort of all entries in stream order gives the expected merge.
  const expected = streams.flat().sort((a, b) => a.timestampMs - b.timestampMs);
  const merged = within(1000, "merging 200,000 entries", () => mergeStreams(streams));
  eq(merged.length, 200_000, "length");
  const bad = merged.findIndex((e, i) => e.timestampMs !== expected[i].timestampMs || e.message !== expected[i].message);
  if (bad >= 0) eq(merged[bad], expected[bad], `entry ${bad}`);
});

test("median: a single value", () => {
  eq(medians([42]), [42]);
});

test("median: even count averages the middle two", () => {
  eq(medians([1, 2, 10, 4]), [1, 1.5, 2, 3]);
});

test("median: unsorted input with duplicates", () => {
  eq(medians([7, 3, 3, 9, 1, 3]), [7, 5, 3, 5, 3, 3]);
});

test("median: falling then rising values", () => {
  eq(medians([5, 4, 3, 2, 1, 6, 7, 8, 9, 10]), [5, 4.5, 4, 3.5, 3, 3.5, 4, 4.5, 5, 5.5]);
});

test("median: large values don't overflow", () => {
  eq(medians([2_000_000_000, 2_100_000_000, 0]), [2_000_000_000, 2_050_000_000, 2_000_000_000]);
  eq(medians([0, 0]), [0, 0]);
});

test("median: 200,000 records with a median after each", () => {
  const tracker = new LatencyTracker();
  const total = within(500, "200,000 records and medians", () => {
    let state = 1;
    let sum = 0;
    for (let i = 0; i < 200_000; i++) {
      state = (state * 48271) % 2147483647;
      tracker.record(state % 100_000);
      sum += tracker.median();
    }
    return sum;
  });
  eq(total, 10_002_450_897.5, "sum of the medians");
});

test("closest: nearest first", () => {
  const drivers = [driver("ada", 1, 1), driver("grace", 5, 5), driver("linus", -2, 0), driver("ken", 0, 3)];
  eq(kClosest(drivers, 0, 0, 2), ["ada", "linus"]);
  eq(kClosest(drivers, 0, 0, 3), ["ada", "linus", "ken"]);
});

test("closest: ties go to the smaller id", () => {
  const drivers = [
    driver("noor", 0, 5),
    driver("linus", 4, -3),
    driver("grace", 5, 0),
    driver("ada", 3, 4),
    driver("alan", 1, -1),
  ];
  eq(kClosest(drivers, 0, 0, 3), ["alan", "ada", "grace"]);
  eq(kClosest(drivers, 0, 0, 5), ["alan", "ada", "grace", "linus", "noor"]);
});

test("closest: k larger than the number of drivers", () => {
  eq(kClosest([driver("grace", 2, 2), driver("ada", 1, 0)], 0, 0, 5), ["ada", "grace"]);
});

test("closest: k = 0 and no drivers", () => {
  eq(kClosest([driver("ada", 0, 0)], 0, 0, 0), []);
  eq(kClosest([], 3, 4, 2), []);
});

test("closest: pickup point away from the origin", () => {
  const drivers = [
    driver("grace", 0, 0),
    driver("ken", -20, -3),
    driver("ada", -10, 7),
    driver("edsger", -5, 7),
    driver("linus", -12, 10),
  ];
  eq(kClosest(drivers, -10, 7, 4), ["ada", "linus", "edsger", "grace"]);
});

test("closest: distances need 64 bits", () => {
  const drivers = [
    driver("ada", 31_000_000, -2_000_000),
    driver("grace", 1_000_000, 27_000_000),
    driver("linus", -20_000_000, -20_000_000),
    driver("ken", 25_000_000, 15_000_000),
  ];
  eq(kClosest(drivers, 1_000_000, -2_000_000, 3), ["linus", "grace", "ken"]);
});

await run();
