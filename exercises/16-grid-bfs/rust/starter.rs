// A grid is a slice of equal-length rows. '#' is a wall; every other character
// is walkable. Moves go up, down, left or right.

/// Steps from S to E, or -1 if E can't be reached. There is exactly one S and one E.
pub fn shortest_route(grid: &[&str]) -> i32 {
    todo!("implement shortest_route")
}

/// The number of 4-connected regions of walkable cells.
pub fn count_zones(grid: &[&str]) -> usize {
    todo!("implement count_zones")
}

/// For every cell, the steps to the nearest C. Walls and cells no courier can
/// reach get -1.
pub fn distance_to_courier(grid: &[&str]) -> Vec<Vec<i32>> {
    todo!("implement distance_to_courier")
}
