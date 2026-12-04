use std::collections::VecDeque;

/// Walkable neighbours of (r, c). `wrapping_sub` turns 0 - 1 into a huge
/// index, which the bounds check then rejects.
fn neighbours<'a>(grid: &'a [&str], r: usize, c: usize) -> impl Iterator<Item = (usize, usize)> + 'a {
    [(r.wrapping_sub(1), c), (r + 1, c), (r, c.wrapping_sub(1)), (r, c + 1)]
        .into_iter()
        .filter(move |&(nr, nc)| grid.get(nr).and_then(|row| row.as_bytes().get(nc)).is_some_and(|&b| b != b'#'))
}

fn cells_with<'a>(grid: &'a [&str], ch: u8) -> impl Iterator<Item = (usize, usize)> + 'a {
    grid.iter().enumerate().flat_map(move |(r, row)| {
        row.bytes().enumerate().filter(move |&(_, b)| b == ch).map(move |(c, _)| (r, c))
    })
}

/// Breadth-first search from every source at once. Returns each cell's steps
/// to the nearest source, or -1 where no source can reach.
fn distances_from(grid: &[&str], sources: impl Iterator<Item = (usize, usize)>) -> Vec<Vec<i32>> {
    let mut dist: Vec<Vec<i32>> = grid.iter().map(|row| vec![-1; row.len()]).collect();
    let mut queue = VecDeque::new();
    for (r, c) in sources {
        dist[r][c] = 0;
        queue.push_back((r, c));
    }
    while let Some((r, c)) = queue.pop_front() {
        for (nr, nc) in neighbours(grid, r, c) {
            if dist[nr][nc] == -1 {
                dist[nr][nc] = dist[r][c] + 1;
                queue.push_back((nr, nc));
            }
        }
    }
    dist
}

pub fn shortest_route(grid: &[&str]) -> i32 {
    let (er, ec) = cells_with(grid, b'E').next().expect("the grid has an E");
    distances_from(grid, cells_with(grid, b'S'))[er][ec]
}

pub fn count_zones(grid: &[&str]) -> usize {
    let mut seen: Vec<Vec<bool>> = grid.iter().map(|row| vec![false; row.len()]).collect();
    let mut zones = 0;
    for (r, row) in grid.iter().enumerate() {
        for (c, b) in row.bytes().enumerate() {
            if b == b'#' || seen[r][c] {
                continue;
            }
            zones += 1;
            // Flood the zone with an explicit stack; recursion this deep
            // would overflow the call stack.
            seen[r][c] = true;
            let mut stack = vec![(r, c)];
            while let Some((cr, cc)) = stack.pop() {
                for (nr, nc) in neighbours(grid, cr, cc) {
                    if !seen[nr][nc] {
                        seen[nr][nc] = true;
                        stack.push((nr, nc));
                    }
                }
            }
        }
    }
    zones
}

pub fn distance_to_courier(grid: &[&str]) -> Vec<Vec<i32>> {
    distances_from(grid, cells_with(grid, b'C'))
}
