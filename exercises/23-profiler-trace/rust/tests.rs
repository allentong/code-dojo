mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn s(ts: i64, stack: &[&str]) -> Sample {
    Sample { ts, stack: stack.iter().map(|name| name.to_string()).collect() }
}

fn start(ts: i64, name: &str) -> Event {
    Event { kind: Kind::Start, ts, name: name.to_string() }
}

fn end(ts: i64, name: &str) -> Event {
    Event { kind: Kind::End, ts, name: name.to_string() }
}

fn lines(items: &[&str]) -> Vec<String> {
    items.iter().map(|line| line.to_string()).collect()
}

/// A random walk over call stacks: each sample pops 0 to 2 frames and pushes 0 to 2.
fn big_profile(n: usize) -> Vec<Sample> {
    let mut state: i64 = 1;
    let mut next = move || {
        state = state * 48_271 % 2_147_483_647;
        state
    };
    let mut stack = vec!["main".to_string()];
    let mut samples = Vec::with_capacity(n);
    let mut ts = 0;
    for _ in 0..n {
        let mut pops = next() % 3;
        while pops > 0 && stack.len() > 1 {
            stack.pop();
            pops -= 1;
        }
        let mut pushes = next() % 3;
        while pushes > 0 && stack.len() < 12 {
            stack.push(format!("fn{}", next() % 50));
            pushes -= 1;
        }
        ts += 1 + next() % 20;
        samples.push(Sample { ts, stack: stack.clone() });
    }
    samples
}

fn main() {
    let mut t = Suite::new();
    t.test("L1 no samples give no events", || eq(to_events(&[]), vec![]));
    t.test("L1 one sample starts and ends its frames", || {
        eq(
            to_events(&[s(5, &["main", "a"])]),
            vec![start(5, "main"), start(5, "a"), end(5, "a"), end(5, "main")],
        )
    });
    t.test("L1 a deeper call starts only the new frame", || {
        eq(
            to_events(&[s(0, &["main"]), s(5, &["main", "a"]), s(9, &["main"])]),
            vec![start(0, "main"), start(5, "a"), end(9, "a"), end(9, "main")],
        )
    });
    t.test("L1 a sibling call ends one frame and starts the other", || {
        eq(
            to_events(&[s(0, &["main", "a"]), s(4, &["main", "b"])]),
            vec![start(0, "main"), start(0, "a"), end(4, "a"), start(4, "b"), end(4, "b"), end(4, "main")],
        )
    });
    t.test("L1 ends go innermost first, starts outermost first", || {
        eq(
            to_events(&[s(1, &["main", "a", "b", "c"]), s(2, &["main", "x", "y"])]),
            vec![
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
            ],
        )
    });
    t.test("L1 matching stops at the first different frame", || {
        eq(
            to_events(&[s(0, &["main", "a", "c"]), s(3, &["main", "b", "c"])]),
            vec![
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
            ],
        )
    });
    t.test("L1 the same name at another depth is a new frame", || {
        eq(
            to_events(&[s(0, &["main", "a"]), s(1, &["a"])]),
            vec![start(0, "main"), start(0, "a"), end(1, "a"), end(1, "main"), start(1, "a"), end(1, "a")],
        )
    });
    t.test("L1 recursion makes separate frames", || {
        eq(
            to_events(&[
                s(0, &["main", "f"]),
                s(2, &["main", "f", "f"]),
                s(4, &["main", "f", "f", "f"]),
                s(6, &["main", "f"]),
            ]),
            vec![
                start(0, "main"),
                start(0, "f"),
                start(2, "f"),
                start(4, "f"),
                end(6, "f"),
                end(6, "f"),
                end(6, "f"),
                end(6, "main"),
            ],
        )
    });
    t.test("L1 an empty stack ends every frame", || {
        eq(
            to_events(&[s(0, &["main", "a"]), s(3, &[]), s(7, &["main"])]),
            vec![start(0, "main"), start(0, "a"), end(3, "a"), end(3, "main"), start(7, "main"), end(7, "main")],
        )
    });
    t.test("L1 an unchanged stack adds no events", || {
        eq(
            to_events(&[s(0, &["main"]), s(1, &["main"]), s(2, &["main"])]),
            vec![start(0, "main"), end(2, "main")],
        )
    });
    t.test("L1 a profile that ends idle has nothing left to end", || {
        eq(to_events(&[s(0, &["main"]), s(5, &[])]), vec![start(0, "main"), end(5, "main")])
    });

    t.test("L2 no samples give no lines", || eq(folded(&[]), lines(&[])));
    t.test("L2 counts samples with exactly the same stack", || {
        eq(
            folded(&[s(0, &["main", "a"]), s(1, &["main"]), s(2, &["main", "a"]), s(3, &["main", "a", "b"])]),
            lines(&["main 1", "main;a 2", "main;a;b 1"]),
        )
    });
    t.test("L2 lines are sorted by stack text", || {
        eq(
            folded(&[
                s(0, &["main", "parse"]),
                s(1, &["main", "eval"]),
                s(2, &["main"]),
                s(3, &["main", "eval", "add"]),
            ]),
            lines(&["main 1", "main;eval 1", "main;eval;add 1", "main;parse 1"]),
        )
    });
    t.test("L2 sorting uses character codes", || {
        eq(
            folded(&[s(0, &["main", "zip"]), s(1, &["main", "Zip"]), s(2, &["main", "_init"])]),
            lines(&["main;Zip 1", "main;_init 1", "main;zip 1"]),
        )
    });
    t.test("L2 empty stacks are left out", || {
        eq(folded(&[s(0, &[]), s(1, &["main"]), s(2, &[])]), lines(&["main 1"]));
        eq(folded(&[s(0, &[]), s(1, &[])]), lines(&[]));
    });
    t.test("L2 the order of frames matters", || {
        eq(
            folded(&[s(0, &["main", "a", "b"]), s(1, &["main", "b", "a"]), s(2, &["main", "a", "b"])]),
            lines(&["main;a;b 2", "main;b;a 1"]),
        )
    });
    t.test("L2 recursive frames are all kept", || {
        eq(
            folded(&[s(0, &["main", "f", "f"]), s(1, &["main", "f"]), s(2, &["main", "f", "f"])]),
            lines(&["main;f 1", "main;f;f 2"]),
        )
    });

    t.test("L3 no samples give no lines", || eq(hottest(&[], 3), lines(&[])));
    t.test("L3 a sample's time goes to its innermost frame", || {
        eq(
            hottest(&[s(0, &["main", "a"]), s(10, &["main", "b"]), s(15, &["main", "a"]), s(40, &["main"])], 5),
            lines(&["a 35", "b 5"]),
        )
    });
    t.test("L3 the last sample lasts zero", || {
        eq(hottest(&[s(0, &["main"]), s(7, &["main", "z"])], 5), lines(&["main 7"]))
    });
    t.test("L3 callers get only their own samples", || {
        eq(
            hottest(&[s(0, &["main", "a", "b"]), s(10, &["main", "a"]), s(30, &["main"]), s(31, &["main"])], 5),
            lines(&["a 20", "b 10", "main 1"]),
        )
    });
    t.test("L3 ties go to the name that sorts first", || {
        eq(
            hottest(&[s(0, &["main", "b"]), s(10, &["main", "a"]), s(20, &["main", "c"]), s(25, &["main"])], 5),
            lines(&["a 10", "b 10", "c 5"]),
        )
    });
    t.test("L3 at most k lines", || {
        let samples = [s(0, &["main", "b"]), s(10, &["main", "a"]), s(20, &["main", "c"]), s(25, &["main"])];
        eq_msg("k = 2", hottest(&samples, 2), lines(&["a 10", "b 10"]));
        eq_msg("k = 0", hottest(&samples, 0), lines(&[]));
        eq_msg("k = 100", hottest(&samples, 100), lines(&["a 10", "b 10", "c 5"]));
    });
    t.test("L3 idle samples count for nobody", || {
        eq(hottest(&[s(0, &[]), s(100, &["main"]), s(130, &[]), s(1000, &["main"])], 5), lines(&["main 30"]))
    });
    t.test("L3 recursion counts each sample once", || {
        eq(hottest(&[s(0, &["main", "f", "f"]), s(4, &["main", "f"]), s(10, &["main"])], 5), lines(&["f 10"]))
    });
    t.test("L3 totals can pass 2^31", || {
        eq(
            hottest(&[s(0, &["main", "load"]), s(3_000_000_000, &["main", "load"]), s(6_000_000_000, &["main"])], 5),
            lines(&["load 6000000000"]),
        )
    });

    t.test("100,000 samples through all three levels within 2 seconds", || {
        let samples = big_profile(100_000);
        let (events, folded_lines, top) = within(2000, "to_events, folded and hottest", || {
            (to_events(&samples), folded(&samples), hottest(&samples, 3))
        });
        eq_msg("number of events", events.len(), 186_764);
        eq_msg("last event", events.last().cloned(), Some(end(samples[samples.len() - 1].ts, "main")));
        eq_msg("number of folded lines", folded_lines.len(), 63_917);
        eq_msg(
            "first and last folded lines",
            (folded_lines[0].as_str(), folded_lines[folded_lines.len() - 1].as_str()),
            ("main 3692", "main;fn9;fn9;fn5 1"),
        );
        eq_msg("top 3", top, lines(&["main 39026", "fn29 21312", "fn14 21211"]));
    });
    t.run();
}
