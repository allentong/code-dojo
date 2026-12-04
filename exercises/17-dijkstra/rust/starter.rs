/// A one-way road: `(from, to, cost)`. Costs are never negative.
pub type Road = (usize, usize, i64);

/// The cheapest total cost from `start` to every node `0..n`: 0 for `start`,
/// -1 for nodes no route reaches.
pub fn cheapest_from(n: usize, roads: &[Road], start: usize) -> Vec<i64> {
    todo!("implement cheapest_from")
}

/// One cheapest route from `start` to `goal` as the nodes it visits,
/// `vec![start]` when they are equal, or `None` when no route reaches `goal`.
pub fn cheapest_path(n: usize, roads: &[Road], start: usize, goal: usize) -> Option<Vec<usize>> {
    todo!("implement cheapest_path")
}
