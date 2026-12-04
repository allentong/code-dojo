use std::cmp::Reverse;
use std::collections::BinaryHeap;

/// A one-way road: `(from, to, cost)`. Costs are never negative.
pub type Road = (usize, usize, i64);

pub fn cheapest_from(n: usize, roads: &[Road], start: usize) -> Vec<i64> {
    let (cost, _) = dijkstra(n, roads, start);
    cost.into_iter().map(|c| c.unwrap_or(-1)).collect()
}

pub fn cheapest_path(n: usize, roads: &[Road], start: usize, goal: usize) -> Option<Vec<usize>> {
    let (cost, prev) = dijkstra(n, roads, start);
    cost[goal]?;
    let mut path = vec![goal];
    let mut node = goal;
    while node != start {
        node = prev[node];
        path.push(node);
    }
    path.reverse();
    Some(path)
}

/// `cost[v]` is the cheapest total from `start` to `v` (`None` if no route
/// reaches it), and `prev[v]` is the node before `v` on one cheapest route.
fn dijkstra(n: usize, roads: &[Road], start: usize) -> (Vec<Option<i64>>, Vec<usize>) {
    let mut outgoing: Vec<Vec<(usize, i64)>> = vec![Vec::new(); n];
    for &(from, to, cost) in roads {
        outgoing[from].push((to, cost));
    }

    let mut cost: Vec<Option<i64>> = vec![None; n];
    let mut prev = vec![start; n];
    let mut queue = BinaryHeap::new(); // a max-heap, so entries are wrapped in Reverse
    cost[start] = Some(0);
    queue.push(Reverse((0, start)));
    while let Some(Reverse((total, node))) = queue.pop() {
        // A node can sit in the queue several times; only its cheapest entry counts.
        if cost[node].is_some_and(|best| total > best) {
            continue;
        }
        for &(next, step) in &outgoing[node] {
            let candidate = total + step;
            if cost[next].map_or(true, |best| candidate < best) {
                cost[next] = Some(candidate);
                prev[next] = node;
                queue.push(Reverse((candidate, next)));
            }
        }
    }
    (cost, prev)
}
