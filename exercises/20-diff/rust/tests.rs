mod dojo;
mod solution;

use dojo::*;
use solution::*;

/// A fixed pseudo-random sequence, the same in every language.
fn lcg(count: usize) -> Vec<u64> {
    let mut state = 1u64;
    (0..count)
        .map(|_| {
            state = state * 48_271 % 2_147_483_647;
            state
        })
        .collect()
}

fn lines(expected: &[&str]) -> Vec<String> {
    expected.iter().map(|s| s.to_string()).collect()
}

fn main() {
    let mut t = Suite::new();
    t.test("edit distance: identical strings", || {
        eq(edit_distance("kitten", "kitten"), 0);
        eq(edit_distance("", ""), 0);
    });
    t.test("edit distance: to and from the empty string", || {
        eq(edit_distance("", "abc"), 3);
        eq(edit_distance("abc", ""), 3);
    });
    t.test("edit distance: one substitution", || eq(edit_distance("cat", "cut"), 1));
    t.test("edit distance: classic examples", || {
        eq(edit_distance("kitten", "sitting"), 3);
        eq(edit_distance("flaw", "lawn"), 2);
        eq(edit_distance("intention", "execution"), 5);
    });
    t.test("edit distance: is symmetric", || {
        eq(edit_distance("sunday", "saturday"), 3);
        eq(edit_distance("saturday", "sunday"), 3);
    });
    t.test("edit distance: case matters", || eq(edit_distance("Ada", "ada"), 1));
    t.test("edit distance: nothing in common", || {
        eq(edit_distance("abc", "xyz"), 3);
        eq(edit_distance("ab", "xyz"), 3);
    });
    t.test("edit distance: two long strings within 2 s", || {
        let chars: String = lcg(4000).iter().map(|s| b"abcd"[(s % 4) as usize] as char).collect();
        let (a, b) = chars.split_at(2000);
        let distance = within(2000, "edit_distance on 2,000 x 2,000", || edit_distance(a, b));
        eq(distance, 1058);
    });
    t.test("diff: both files empty", || eq(diff_lines(&[], &[]), lines(&[])));
    t.test("diff: identical files keep every line", || {
        eq(diff_lines(&["a", "b", "c"], &["a", "b", "c"]), lines(&["  a", "  b", "  c"]));
    });
    t.test("diff: every line added or removed", || {
        eq(diff_lines(&[], &["x", "y"]), lines(&["+ x", "+ y"]));
        eq(diff_lines(&["x", "y"], &[]), lines(&["- x", "- y"]));
    });
    t.test("diff: one changed line is a removal then an addition", || {
        eq(diff_lines(&["a", "b", "c"], &["a", "B", "c"]), lines(&["  a", "- b", "+ B", "  c"]));
        eq(diff_lines(&["x"], &["y"]), lines(&["- x", "+ y"]));
    });
    t.test("diff: lines inserted in the middle", || {
        eq(diff_lines(&["a", "d"], &["a", "b", "c", "d"]), lines(&["  a", "+ b", "+ c", "  d"]));
    });
    t.test("diff: keeps the longest common part", || {
        eq(
            diff_lines(&["a", "b", "c", "d", "e"], &["e", "a", "b", "c", "d"]),
            lines(&["+ e", "  a", "  b", "  c", "  d", "- e"]),
        );
        eq(
            diff_lines(&["e", "a", "b", "c", "d"], &["a", "b", "c", "d", "e"]),
            lines(&["- e", "  a", "  b", "  c", "  d", "+ e"]),
        );
    });
    t.test("diff: ties prefer removing from a", || {
        eq(diff_lines(&["a", "b"], &["b", "a"]), lines(&["- a", "  b", "+ a"]));
        eq(diff_lines(&["x", "x", "y"], &["x", "y", "y"]), lines(&["  x", "- x", "  y", "+ y"]));
    });
    t.test("diff: lines are compared exactly", || {
        eq(diff_lines(&["a", "", "b "], &["a", "", "b"]), lines(&["  a", "  ", "- b ", "+ b"]));
    });
    t.test("diff: config file", || {
        eq(
            diff_lines(
                &["host = example.com", "port = 8080", "debug = false", "workers = 4"],
                &["host = example.com", "port = 9090", "debug = false", "workers = 4", "timeout = 30"],
            ),
            lines(&[
                "  host = example.com",
                "- port = 8080",
                "+ port = 9090",
                "  debug = false",
                "  workers = 4",
                "+ timeout = 30",
            ]),
        );
    });
    t.test("diff: two 1,000-line files within 2 s", || {
        let all: Vec<String> = lcg(2000).iter().map(|s| format!("item {}", s % 30)).collect();
        let all: Vec<&str> = all.iter().map(String::as_str).collect();
        let (a, b) = all.split_at(1000);
        let diff = within(2000, "diff_lines on 1,000 x 1,000", || diff_lines(a, b));
        let kept = diff.iter().filter(|line| line.starts_with("  ")).count();
        eq_msg("kept lines (the LCS length)", kept, 303);
        eq_msg("diff length", diff.len(), 1697);
        eq_msg(
            "first six lines",
            diff[..6].to_vec(),
            lines(&["+ item 19", "+ item 21", "+ item 10", "+ item 4", "+ item 20", "  item 1"]),
        );
        let side = |keep: char| -> Vec<&str> {
            diff.iter()
                .filter(|line| line.starts_with(keep) || line.starts_with(' '))
                .map(|line| &line[2..])
                .collect()
        };
        check(side('-') == a, "kept and removed lines don't rebuild a");
        check(side('+') == b, "kept and added lines don't rebuild b");
    });
    t.run();
}
