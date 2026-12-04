/// A binary tree node. `None` is the empty tree.
#[derive(Debug)]
pub struct Node {
    pub val: i32,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

pub fn max_depth(root: Option<&Node>) -> usize {
    match root {
        None => 0,
        Some(node) => 1 + max_depth(node.left.as_deref()).max(max_depth(node.right.as_deref())),
    }
}

pub fn level_order(root: Option<&Node>) -> Vec<Vec<i32>> {
    let mut levels = Vec::new();
    let mut level: Vec<&Node> = root.into_iter().collect();
    while !level.is_empty() {
        levels.push(level.iter().map(|node| node.val).collect());
        level = level
            .iter()
            .flat_map(|node| [node.left.as_deref(), node.right.as_deref()])
            .flatten()
            .collect();
    }
    levels
}

pub fn diameter(root: Option<&Node>) -> usize {
    height_and_diameter(root).1
}

/// Returns the subtree's height in nodes and its longest path in edges. The
/// longest path through a node has left height + right height edges.
fn height_and_diameter(node: Option<&Node>) -> (usize, usize) {
    let Some(node) = node else { return (0, 0) };
    let (left_height, left_best) = height_and_diameter(node.left.as_deref());
    let (right_height, right_best) = height_and_diameter(node.right.as_deref());
    let through = left_height + right_height;
    (1 + left_height.max(right_height), through.max(left_best).max(right_best))
}

pub fn lowest_common_ancestor(root: Option<&Node>, p: i32, q: i32) -> i32 {
    find_ancestor(root, p, q).expect("p and q must both be in the tree").val
}

/// The ancestor if both p and q are under `node`, otherwise whichever of them
/// it found, otherwise None.
fn find_ancestor(node: Option<&Node>, p: i32, q: i32) -> Option<&Node> {
    let node = node?;
    if node.val == p || node.val == q {
        return Some(node);
    }
    match (find_ancestor(node.left.as_deref(), p, q), find_ancestor(node.right.as_deref(), p, q)) {
        (Some(_), Some(_)) => Some(node),
        (left, right) => left.or(right),
    }
}

pub fn is_valid_bst(root: Option<&Node>) -> bool {
    in_range(root, None, None)
}

/// Every value under `node` must be strictly between `low` and `high`. `None`
/// means that side has no bound.
fn in_range(node: Option<&Node>, low: Option<i32>, high: Option<i32>) -> bool {
    let Some(node) = node else { return true };
    low.is_none_or(|low| node.val > low)
        && high.is_none_or(|high| node.val < high)
        && in_range(node.left.as_deref(), low, Some(node.val))
        && in_range(node.right.as_deref(), Some(node.val), high)
}
