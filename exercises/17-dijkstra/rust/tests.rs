mod dojo;
mod solution;

use std::collections::HashMap;

use dojo::*;
use solution::*;

/// Fails unless `path` goes from start to goal along existing roads and its
/// total, taking the cheapest road for each step, is `expected`. Any cheapest
/// route passes.
fn check_path(roads: &[Road], path: Option<Vec<usize>>, start: usize, goal: usize, expected: i64) {
    let Some(route) = path else {
        fail(format!("expected a route from {start} to {goal}, got None"));
    };
    check(!route.is_empty(), "the route is empty");
    eq_msg("first node", route[0], start);
    eq_msg("last node", route[route.len() - 1], goal);
    let mut cheapest_road: HashMap<(usize, usize), i64> = HashMap::new();
    for &(from, to, cost) in roads {
        let best = cheapest_road.entry((from, to)).or_insert(cost);
        *best = (*best).min(cost);
    }
    let mut total = 0i64;
    for (i, step) in route.windows(2).enumerate() {
        match cheapest_road.get(&(step[0], step[1])) {
            Some(&cost) => total += cost,
            None => fail(format!(
                "step {} goes from {} to {}, but there is no such road",
                i + 1,
                step[0],
                step[1]
            )),
        }
    }
    eq_msg("route cost", total, expected);
}

const EXAMPLE: &[Road] = &[(0, 1, 10), (0, 2, 1), (2, 1, 2), (1, 3, 1), (2, 3, 7)];

const CITY: &[Road] = &[
    (0, 1, 7),
    (0, 2, 9),
    (0, 5, 14),
    (1, 2, 10),
    (1, 3, 15),
    (2, 3, 11),
    (2, 5, 2),
    (3, 4, 6),
    (5, 4, 9),
    (4, 6, 1),
    (6, 3, 1),
];

const BIG_N: usize = 100_000;

/// A ring road with cheap tolls through every node, listed backwards, plus
/// expressways between random nodes with expensive tolls. The numbers come
/// from a seeded generator, so every language builds the same map.
fn big_city() -> Vec<Road> {
    let mut state: u64 = 1;
    let mut next = move || {
        state = state * 48_271 % 2_147_483_647;
        state
    };
    let n = BIG_N as u64;
    let mut roads = Vec::with_capacity(400_000);
    for i in (0..n).rev() {
        roads.push((i as usize, ((i + 1) % n) as usize, (next() % 10) as i64));
    }
    while roads.len() < 400_000 {
        let from = (next() % n) as usize;
        let to = (next() % n) as usize;
        let cost = (100_000 + next() % 900_000) as i64;
        roads.push((from, to, cost));
    }
    roads
}

fn main() {
    let mut t = Suite::new();
    t.test("a single node", || {
        eq(cheapest_from(1, &[], 0), vec![0]);
        eq(cheapest_path(1, &[], 0, 0), Some(vec![0]));
    });
    t.test("unreachable nodes are -1", || {
        eq(cheapest_from(4, &[(0, 1, 5)], 0), vec![0, 5, -1, -1])
    });
    t.test("roads are one-way", || {
        eq_msg("from 0", cheapest_from(2, &[(1, 0, 3)], 0), vec![0, -1]);
        eq_msg("from 1", cheapest_from(2, &[(1, 0, 3)], 1), vec![3, 0]);
    });
    t.test("a route with more stops can be cheaper", || {
        eq_msg("from 0", cheapest_from(4, EXAMPLE, 0), vec![0, 3, 1, 4]);
        eq_msg("from 3", cheapest_from(4, EXAMPLE, 3), vec![-1, -1, -1, 0]);
    });
    t.test("parallel roads: the cheapest one counts", || {
        let roads = [(0, 1, 7), (0, 1, 2), (0, 1, 5), (1, 2, 4), (1, 2, 1)];
        eq(cheapest_from(3, &roads, 0), vec![0, 2, 3]);
    });
    t.test("self-loops and free roads", || {
        let roads = [(0, 0, 0), (0, 1, 0), (1, 1, 4), (1, 0, 0), (1, 2, 0), (2, 2, 9)];
        eq(cheapest_from(3, &roads, 0), vec![0, 0, 0]);
    });
    t.test("start in the middle", || {
        let ring = [(0, 1, 1), (1, 2, 1), (2, 3, 1), (3, 4, 1), (4, 0, 1)];
        eq(cheapest_from(5, &ring, 2), vec![3, 4, 0, 1, 2]);
    });
    t.test("a small city", || eq(cheapest_from(7, CITY, 0), vec![0, 7, 9, 20, 20, 11, 21]));
    t.test("totals above 2^31 need 64-bit integers", || {
        let roads = [
            (0, 1, 1_000_000_000),
            (1, 2, 1_000_000_000),
            (2, 3, 1_000_000_000),
            (3, 4, 1_000_000_000),
            (0, 4, 5_000_000_000),
        ];
        eq(
            cheapest_from(5, &roads, 0),
            vec![0, 1_000_000_000, 2_000_000_000, 3_000_000_000, 4_000_000_000],
        );
        check_path(&roads, cheapest_path(5, &roads, 0, 4), 0, 4, 4_000_000_000);
    });
    t.test("path from a node to itself", || {
        eq(cheapest_path(3, &[(0, 1, 1), (1, 0, 1), (1, 1, 0)], 1, 1), Some(vec![1]));
    });
    t.test("no path to an unreachable node", || {
        eq_msg("no road reaches 2", cheapest_path(3, &[(0, 1, 1)], 0, 2), None);
        eq_msg("the only road goes the other way", cheapest_path(2, &[(1, 0, 1)], 0, 1), None);
        eq_msg("3 has no outgoing roads", cheapest_path(4, EXAMPLE, 3, 0), None);
    });
    t.test("path follows the cheapest route", || {
        check_path(EXAMPLE, cheapest_path(4, EXAMPLE, 0, 3), 0, 3, 4);
        check_path(CITY, cheapest_path(7, CITY, 0, 6), 0, 6, 21);
        check_path(CITY, cheapest_path(7, CITY, 0, 3), 0, 3, 20);
    });
    t.test("path uses the cheapest parallel road", || {
        let roads = [(0, 1, 9), (0, 1, 1), (1, 2, 1), (0, 2, 5)];
        check_path(&roads, cheapest_path(3, &roads, 0, 2), 0, 2, 2);
    });
    t.test("any cheapest path is accepted when routes tie", || {
        let diamond = [(0, 1, 1), (0, 2, 1), (1, 3, 1), (2, 3, 1)];
        check_path(&diamond, cheapest_path(4, &diamond, 0, 3), 0, 3, 2);
    });
    t.test("path through free roads and loops", || {
        let roads = [(0, 1, 0), (1, 0, 0), (1, 1, 0), (1, 2, 0), (2, 1, 0), (2, 3, 3), (0, 3, 4)];
        check_path(&roads, cheapest_path(4, &roads, 0, 3), 0, 3, 3);
        check_path(&roads, cheapest_path(4, &roads, 2, 0), 2, 0, 0);
    });
    t.test("100,000 nodes and 400,000 roads", || {
        let roads = big_city();
        let cost = within(3000, "cheapest_from on 100,000 nodes", || cheapest_from(BIG_N, &roads, 0));
        eq_msg("length", cost.len(), BIG_N);
        eq_msg("unreachable nodes", cost.iter().filter(|&&c| c == -1).count(), 0);
        eq_msg("sum of costs", cost.iter().sum::<i64>(), 9_943_492_345);
        eq_msg("largest cost", cost.iter().copied().max(), Some(126_878));
        eq_msg("cost to node 48853", cost[48_853], 126_878);
    });
    t.test("cheapest path across the large map", || {
        let roads = big_city();
        let path = within(3000, "cheapest_path on 100,000 nodes", || {
            cheapest_path(BIG_N, &roads, 0, 48_853)
        });
        check_path(&roads, path, 0, 48_853, 126_878);
    });
    t.run();
}
