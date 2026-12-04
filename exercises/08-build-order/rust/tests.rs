mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn order(names: &[&str]) -> Result<Vec<String>, CycleError> {
    Ok(names.iter().map(|s| s.to_string()).collect())
}

fn blocked(names: &[&str]) -> Result<Vec<String>, CycleError> {
    Err(CycleError { blocked: names.iter().map(|s| s.to_string()).collect() })
}

fn main() {
    let mut t = Suite::new();
    t.test("no tasks", || eq(build_order(&[], &[]), order(&[])));
    t.test("no dependencies runs tasks alphabetically", || {
        eq(build_order(&["c", "a", "b"], &[]), order(&["a", "b", "c"]))
    });
    t.test("chain", || {
        eq(build_order(&["c", "b", "a"], &[("c", "b"), ("b", "a")]), order(&["c", "b", "a"]))
    });
    t.test("diamond", || {
        eq(
            build_order(&["d", "c", "b", "a"], &[("a", "b"), ("a", "c"), ("b", "d"), ("c", "d")]),
            order(&["a", "b", "c", "d"]),
        )
    });
    t.test("smallest ready task runs first", || {
        eq(build_order(&["c", "b", "a"], &[("c", "a")]), order(&["b", "c", "a"]))
    });
    t.test("ready set changes as tasks finish", || {
        eq(
            build_order(&["x", "y", "a", "b"], &[("y", "a"), ("x", "b")]),
            order(&["x", "b", "y", "a"]),
        )
    });
    t.test("two-task cycle", || {
        eq(build_order(&["a", "b"], &[("a", "b"), ("b", "a")]), blocked(&["a", "b"]))
    });
    t.test("self-dependency", || eq(build_order(&["a", "b"], &[("a", "a")]), blocked(&["a"])));
    t.test("a cycle blocks everything downstream", || {
        eq(
            build_order(&["a", "b", "c", "d"], &[("a", "b"), ("b", "c"), ("c", "b"), ("c", "d")]),
            blocked(&["b", "c", "d"]),
        )
    });
    t.test("duplicate dependencies count once", || {
        eq(build_order(&["a", "b"], &[("a", "b"), ("a", "b")]), order(&["a", "b"]))
    });
    t.test("1,000-task chain", || {
        let names: Vec<String> = (0..1000).map(|i| format!("t{i:04}")).collect();
        let tasks: Vec<&str> = names.iter().map(String::as_str).collect();
        let deps: Vec<(&str, &str)> =
            names.windows(2).rev().map(|w| (w[0].as_str(), w[1].as_str())).collect();
        match build_order(&tasks, &deps) {
            Ok(got) => {
                eq_msg("number of tasks", got.len(), names.len());
                check(got == names, "tasks should run in chain order t0000, t0001, ..., t0999");
            }
            Err(e) => fail(format!("expected an order, got {e:?}")),
        }
    });
    t.run();
}
