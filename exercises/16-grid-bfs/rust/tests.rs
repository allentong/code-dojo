mod dojo;
mod solution;

use dojo::*;
use solution::*;

/// A seeded 600 x 600 city: about 25% walls and 0.5% couriers, S in the
/// top-left corner and E in the bottom-right corner.
fn city_grid() -> Vec<String> {
    let n = 600;
    let mut state: i64 = 7;
    let mut rows: Vec<String> = (0..n)
        .map(|_| {
            (0..n)
                .map(|_| {
                    state = state * 48271 % 2_147_483_647;
                    match state % 1000 {
                        0..=249 => '#',
                        250..=254 => 'C',
                        _ => '.',
                    }
                })
                .collect()
        })
        .collect();
    rows[0].replace_range(0..1, "S");
    rows[n - 1].replace_range(n - 1..n, "E");
    rows
}

fn as_strs(rows: &[String]) -> Vec<&str> {
    rows.iter().map(String::as_str).collect()
}

fn main() {
    let mut t = Suite::new();
    t.test("route: start next to end", || {
        eq(shortest_route(&["SE"]), 1);
        eq(shortest_route(&["E", "S"]), 1);
    });
    t.test("route: around the walls", || {
        eq(shortest_route(&["S.#.", ".##.", "...E"]), 5);
    });
    t.test("route: shortest of several paths", || {
        eq(shortest_route(&["S...#", ".##.#", ".#...", ".#.#.", "...#E"]), 8);
    });
    t.test("route: walled off", || {
        eq(shortest_route(&["S#E"]), -1);
        eq(shortest_route(&["S.", "##", ".E"]), -1);
    });
    t.test("route: every non-wall character is walkable", || {
        eq(shortest_route(&["S.C.x", "####.", "E...."]), 10);
    });
    t.test("route: single column", || {
        eq(shortest_route(&["S", ".", ".", "E"]), 3);
    });
    t.test("zones: no rows or no walkable cells", || {
        eq(count_zones(&[]), 0);
        eq(count_zones(&["##", "##"]), 0);
    });
    t.test("zones: separate regions", || {
        eq(count_zones(&["..#..", "..#..", "#####", ".#.#."]), 5);
    });
    t.test("zones: diagonal neighbours are not connected", || {
        eq(count_zones(&[".#", "#."]), 2);
        eq(count_zones(&[".#.#", "#.#.", ".#.#", "#.#."]), 8);
    });
    t.test("zones: a winding region is one zone", || {
        eq(count_zones(&[".......", "######.", ".....#.", ".###.#.", ".#...#.", ".#####.", "......."]), 1);
    });
    t.test("zones: 600 x 600 open grid is one zone", || {
        let row = ".".repeat(600);
        let open: Vec<&str> = vec![row.as_str(); 600];
        eq(within(1000, "600 x 600 open grid", || count_zones(&open)), 1);
    });
    t.test("couriers: one courier in an open grid", || {
        eq(distance_to_courier(&["...", ".C.", "..."]), vec![vec![2, 1, 2], vec![1, 0, 1], vec![2, 1, 2]]);
    });
    t.test("couriers: nearest of two, walls are -1", || {
        eq(
            distance_to_courier(&["C..#", ".#..", "...C"]),
            vec![vec![0, 1, 2, -1], vec![1, -1, 2, 1], vec![2, 2, 1, 0]],
        );
    });
    t.test("couriers: cells no courier can reach are -1", || {
        eq(distance_to_courier(&["C.#..", "..#.."]), vec![vec![0, 1, -1, -1, -1], vec![1, 2, -1, -1, -1]]);
    });
    t.test("couriers: no couriers", || {
        eq(distance_to_courier(&["S.", ".E"]), vec![vec![-1, -1], vec![-1, -1]]);
        eq(distance_to_courier(&[]), Vec::<Vec<i32>>::new());
    });
    t.test("large: route across a 600 x 600 grid with walls", || {
        let rows = city_grid();
        let city = as_strs(&rows);
        eq(within(1000, "route on a 600 x 600 grid", || shortest_route(&city)), 1198);
    });
    t.test("large: zones in a 600 x 600 grid with walls", || {
        let rows = city_grid();
        let city = as_strs(&rows);
        eq(within(1000, "zones on a 600 x 600 grid", || count_zones(&city)), 1236);
    });
    t.test("large: courier distances on a 600 x 600 grid with walls", || {
        let rows = city_grid();
        let city = as_strs(&rows);
        let dist = within(1000, "courier distances on a 600 x 600 grid", || distance_to_courier(&city));
        eq_msg("rows", dist.len(), 600);
        let (mut sum, mut unreachable, mut farthest) = (0i64, 0, 0);
        for row in &dist {
            eq_msg("columns", row.len(), 600);
            for &d in row {
                if d < 0 {
                    unreachable += 1;
                } else {
                    sum += i64::from(d);
                }
                farthest = farthest.max(d);
            }
        }
        eq_msg("sum of the distances", sum, 2_859_576);
        eq_msg("cells with -1", unreachable, 91_812);
        eq_msg("largest distance", farthest, 38);
    });
    t.run();
}
