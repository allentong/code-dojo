mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn entry(timestamp_ms: i64, message: &str) -> LogEntry {
    LogEntry { timestamp_ms, message: message.to_string() }
}

fn driver(id: &str, x: i32, y: i32) -> Driver {
    Driver { id: id.to_string(), x, y }
}

fn ids(names: &[&str]) -> Vec<String> {
    names.iter().map(|n| n.to_string()).collect()
}

/// Records each value in turn and returns the median after each one.
fn medians(values: &[i32]) -> Vec<f64> {
    let mut tracker = LatencyTracker::new();
    values
        .iter()
        .map(|&v| {
            tracker.record(v);
            tracker.median()
        })
        .collect()
}

fn main() {
    let mut t = Suite::new();
    t.test("merge: no streams", || {
        eq(merge_streams(&[]), vec![]);
    });
    t.test("merge: empty streams are skipped", || {
        eq(merge_streams(&[vec![], vec![entry(1, "a")], vec![]]), vec![entry(1, "a")]);
        eq(merge_streams(&[vec![], vec![]]), vec![]);
    });
    t.test("merge: interleaves two streams", || {
        let a = vec![entry(1, "a1"), entry(4, "a2"), entry(9, "a3")];
        let b = vec![entry(2, "b1"), entry(3, "b2"), entry(10, "b3")];
        eq(
            merge_streams(&[a, b]),
            vec![entry(1, "a1"), entry(2, "b1"), entry(3, "b2"), entry(4, "a2"), entry(9, "a3"), entry(10, "b3")],
        );
    });
    t.test("merge: equal timestamps keep stream order", || {
        let streams = [
            vec![entry(1, "a1"), entry(5, "a2"), entry(5, "a3")],
            vec![entry(5, "b1")],
            vec![entry(2, "c1"), entry(5, "c2")],
        ];
        eq(
            merge_streams(&streams),
            vec![entry(1, "a1"), entry(2, "c1"), entry(5, "a2"), entry(5, "a3"), entry(5, "b1"), entry(5, "c2")],
        );
    });
    t.test("merge: 64-bit timestamps", || {
        let a = vec![entry(1_700_000_000_000, "a1"), entry(1_700_000_000_500, "a2")];
        let b = vec![entry(1_699_999_999_999, "b1"), entry(1_700_000_000_250, "b2")];
        eq(
            merge_streams(&[a, b]),
            vec![
                entry(1_699_999_999_999, "b1"),
                entry(1_700_000_000_000, "a1"),
                entry(1_700_000_000_250, "b2"),
                entry(1_700_000_000_500, "a2"),
            ],
        );
    });
    t.test("merge: 5,000 streams of 40 entries", || {
        let streams: Vec<Vec<LogEntry>> = (0..5000i64)
            .map(|s| {
                let message = format!("s{s}");
                (0..40i64).map(|j| entry(j * 1000 + (s * 7919 + j * 104_729) % 1000, &message)).collect()
            })
            .collect();
        // A stable sort of all entries in stream order gives the expected merge.
        let mut expected: Vec<LogEntry> = streams.concat();
        expected.sort_by_key(|e| e.timestamp_ms);
        let merged = within(1000, "merging 200,000 entries", || merge_streams(&streams));
        eq_msg("length", merged.len(), 200_000);
        if let Some(bad) = (0..merged.len()).find(|&i| merged[i] != expected[i]) {
            eq_msg(&format!("entry {bad}"), &merged[bad], &expected[bad]);
        }
    });
    t.test("median: a single value", || {
        eq(medians(&[42]), vec![42.0]);
    });
    t.test("median: even count averages the middle two", || {
        eq(medians(&[1, 2, 10, 4]), vec![1.0, 1.5, 2.0, 3.0]);
    });
    t.test("median: unsorted input with duplicates", || {
        eq(medians(&[7, 3, 3, 9, 1, 3]), vec![7.0, 5.0, 3.0, 5.0, 3.0, 3.0]);
    });
    t.test("median: falling then rising values", || {
        eq(
            medians(&[5, 4, 3, 2, 1, 6, 7, 8, 9, 10]),
            vec![5.0, 4.5, 4.0, 3.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5],
        );
    });
    t.test("median: large values don't overflow", || {
        eq(
            medians(&[2_000_000_000, 2_100_000_000, 0]),
            vec![2_000_000_000.0, 2_050_000_000.0, 2_000_000_000.0],
        );
        eq(medians(&[0, 0]), vec![0.0, 0.0]);
    });
    t.test("median: 200,000 records with a median after each", || {
        let mut tracker = LatencyTracker::new();
        let total = within(300, "200,000 records and medians", || {
            let (mut state, mut sum) = (1i64, 0.0f64);
            for _ in 0..200_000 {
                state = state * 48271 % 2_147_483_647;
                tracker.record((state % 100_000) as i32);
                sum += tracker.median();
            }
            sum
        });
        eq_msg("sum of the medians", total, 10_002_450_897.5);
    });
    t.test("closest: nearest first", || {
        let drivers = [driver("ada", 1, 1), driver("grace", 5, 5), driver("linus", -2, 0), driver("ken", 0, 3)];
        eq(k_closest(&drivers, 0, 0, 2), ids(&["ada", "linus"]));
        eq(k_closest(&drivers, 0, 0, 3), ids(&["ada", "linus", "ken"]));
    });
    t.test("closest: ties go to the smaller id", || {
        let drivers = [
            driver("noor", 0, 5),
            driver("linus", 4, -3),
            driver("grace", 5, 0),
            driver("ada", 3, 4),
            driver("alan", 1, -1),
        ];
        eq(k_closest(&drivers, 0, 0, 3), ids(&["alan", "ada", "grace"]));
        eq(k_closest(&drivers, 0, 0, 5), ids(&["alan", "ada", "grace", "linus", "noor"]));
    });
    t.test("closest: k larger than the number of drivers", || {
        eq(k_closest(&[driver("grace", 2, 2), driver("ada", 1, 0)], 0, 0, 5), ids(&["ada", "grace"]));
    });
    t.test("closest: k = 0 and no drivers", || {
        eq(k_closest(&[driver("ada", 0, 0)], 0, 0, 0), ids(&[]));
        eq(k_closest(&[], 3, 4, 2), ids(&[]));
    });
    t.test("closest: pickup point away from the origin", || {
        let drivers = [
            driver("grace", 0, 0),
            driver("ken", -20, -3),
            driver("ada", -10, 7),
            driver("edsger", -5, 7),
            driver("linus", -12, 10),
        ];
        eq(k_closest(&drivers, -10, 7, 4), ids(&["ada", "linus", "edsger", "grace"]));
    });
    t.test("closest: distances need 64 bits", || {
        let drivers = [
            driver("ada", 31_000_000, -2_000_000),
            driver("grace", 1_000_000, 27_000_000),
            driver("linus", -20_000_000, -20_000_000),
            driver("ken", 25_000_000, 15_000_000),
        ];
        eq(k_closest(&drivers, 1_000_000, -2_000_000, 3), ids(&["linus", "grace", "ken"]));
    });
    t.run();
}
