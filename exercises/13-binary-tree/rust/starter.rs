/// A binary tree node. `None` is the empty tree.
#[derive(Debug)]
pub struct Node {
    pub val: i32,
    pub left: Option<Box<Node>>,
    pub right: Option<Box<Node>>,
}

/// Number of nodes on the longest root-to-leaf path. The empty tree has depth 0.
pub fn max_depth(root: Option<&Node>) -> usize {
    todo!("implement max_depth")
}

/// The values level by level, each level left to right.
pub fn level_order(root: Option<&Node>) -> Vec<Vec<i32>> {
    todo!("implement level_order")
}

/// Number of edges on the longest path between any two nodes.
pub fn diameter(root: Option<&Node>) -> usize {
    todo!("implement diameter")
}

/// Value of the deepest node with both `p` and `q` in its subtree. Both are in the tree.
pub fn lowest_common_ancestor(root: Option<&Node>, p: i32, q: i32) -> i32 {
    todo!("implement lowest_common_ancestor")
}

/// True when every left subtree holds smaller values and every right subtree larger ones.
pub fn is_valid_bst(root: Option<&Node>) -> bool {
    todo!("implement is_valid_bst")
}
