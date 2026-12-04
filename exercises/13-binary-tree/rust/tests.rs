mod dojo;
mod solution;

use dojo::*;
use solution::*;

/// Builds a tree from level order, where `None` marks a missing child. The
/// k-th present entry (counting from 0) has its children at indexes 2k + 1 and
/// 2k + 2. Children come after their parent, so this links from the back.
fn from_levels(levels: &[Option<i32>]) -> Option<Box<Node>> {
    let mut slots: Vec<Option<Box<Node>>> = levels
        .iter()
        .map(|v| v.map(|val| Box::new(Node { val, left: None, right: None })))
        .collect();
    let mut k = slots.iter().flatten().count();
    for i in (0..slots.len()).rev() {
        if slots[i].is_none() {
            continue;
        }
        k -= 1;
        let left = slots.get_mut(2 * k + 1).and_then(Option::take);
        let right = slots.get_mut(2 * k + 2).and_then(Option::take);
        let node = slots[i].as_mut().unwrap();
        node.left = left;
        node.right = right;
    }
    slots.into_iter().next().flatten()
}

/// `tree("3, 9, 20, null, null, 15, 7")`
fn tree(text: &str) -> Option<Box<Node>> {
    let levels: Vec<Option<i32>> = text
        .split(',')
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| if s == "null" { None } else { Some(s.parse().unwrap()) })
        .collect();
    from_levels(&levels)
}

/// Level order of a complete BST of the given height holding
/// offset + 1 ..= offset + 2^height - 1.
fn complete_levels(height: u32, offset: i32) -> Vec<Option<i32>> {
    let mut out = Vec::new();
    for d in 0..height {
        let step = 1 << (height - 1 - d);
        for i in 0..(1 << d) {
            out.push(Some(offset + (2 * i + 1) * step));
        }
    }
    out
}

const EXAMPLE: &str = "3, 9, 20, null, null, 15, 7";
const LCA_TREE: &str = "3, 5, 1, 6, 2, 0, 8, null, null, 7, 4";

fn main() {
    let mut t = Suite::new();
    t.test("empty tree", || {
        let root = tree("");
        eq_msg("max_depth", max_depth(root.as_deref()), 0);
        eq_msg("level_order", level_order(root.as_deref()), vec![]);
        eq_msg("diameter", diameter(root.as_deref()), 0);
        eq_msg("is_valid_bst", is_valid_bst(root.as_deref()), true);
    });
    t.test("single node", || {
        let root = tree("7");
        eq_msg("max_depth", max_depth(root.as_deref()), 1);
        eq_msg("level_order", level_order(root.as_deref()), vec![vec![7]]);
        eq_msg("diameter", diameter(root.as_deref()), 0);
        eq_msg("lowest_common_ancestor", lowest_common_ancestor(root.as_deref(), 7, 7), 7);
        eq_msg("is_valid_bst", is_valid_bst(root.as_deref()), true);
    });
    t.test("maxDepth of the example tree", || {
        eq(max_depth(tree(EXAMPLE).as_deref()), 3);
        eq(max_depth(tree("1, null, 2").as_deref()), 2);
    });
    t.test("levelOrder of the example tree", || {
        eq(level_order(tree(EXAMPLE).as_deref()), vec![vec![3], vec![9, 20], vec![15, 7]]);
    });
    t.test("levelOrder skips missing children", || {
        eq(
            level_order(tree("1, 2, 3, 4, null, null, 5, 6").as_deref()),
            vec![vec![1], vec![2, 3], vec![4, 5], vec![6]],
        );
    });
    t.test("diameter through the root", || {
        eq(diameter(tree(EXAMPLE).as_deref()), 3);
        eq(diameter(tree("1, 2, 3, 4, 5").as_deref()), 3);
        eq(diameter(tree("1, 2").as_deref()), 1);
    });
    t.test("diameter that skips the root", || {
        // The longest path is 7, 5, 3, 2, 4, 6, 8. The root 1 is not on it.
        eq(diameter(tree("1, 2, null, 3, 4, 5, null, null, 6, 7, null, null, 8").as_deref()), 6);
    });
    t.test("lowestCommonAncestor of two nodes", || {
        let root = tree(LCA_TREE);
        let lca = |p, q| lowest_common_ancestor(root.as_deref(), p, q);
        eq_msg("5 and 1", lca(5, 1), 3);
        eq_msg("7 and 4", lca(7, 4), 2);
        eq_msg("6 and 4", lca(6, 4), 5);
        eq_msg("7 and 8", lca(7, 8), 3);
        eq_msg("0 and 8", lca(0, 8), 1);
        eq_msg("15 and 7 in the example tree", lowest_common_ancestor(tree(EXAMPLE).as_deref(), 15, 7), 20);
    });
    t.test("a node is its own ancestor", || {
        let root = tree(LCA_TREE);
        let lca = |p, q| lowest_common_ancestor(root.as_deref(), p, q);
        eq_msg("5 and 4", lca(5, 4), 5);
        eq_msg("7 and 2", lca(7, 2), 2);
        eq_msg("3 and 8", lca(3, 8), 3);
        eq_msg("4 and 4", lca(4, 4), 4);
    });
    t.test("isValidBst accepts a BST", || {
        eq(is_valid_bst(tree("8, 3, 10, 1, 6, null, 14, null, null, 4, 7, 13").as_deref()), true);
        eq(is_valid_bst(tree("2, 1, 3").as_deref()), true);
    });
    t.test("isValidBst rejects a child on the wrong side", || {
        eq_msg("[2, 3, 1]", is_valid_bst(tree("2, 3, 1").as_deref()), false);
        eq_msg("the example tree", is_valid_bst(tree(EXAMPLE).as_deref()), false);
    });
    t.test("isValidBst checks every ancestor, not just the parent", || {
        eq_msg("3 is in the right subtree of 5", is_valid_bst(tree("5, 1, 6, null, null, 3, 7").as_deref()), false);
        eq_msg("12 is in the left subtree of 10", is_valid_bst(tree("10, 5, 15, 1, 12").as_deref()), false);
    });
    t.test("isValidBst with the 32-bit extremes", || {
        let (min, max) = (i32::MIN, i32::MAX);
        let valid = |levels: &[Option<i32>]| is_valid_bst(from_levels(levels).as_deref());
        eq_msg("[MAX]", valid(&[Some(max)]), true);
        eq_msg("[MAX, MIN]", valid(&[Some(max), Some(min)]), true);
        eq_msg("[MIN, null, MAX]", valid(&[Some(min), None, Some(max)]), true);
        eq_msg("[0, MIN, MAX]", valid(&[Some(0), Some(min), Some(max)]), true);
        eq_msg("[MIN, MAX]", valid(&[Some(min), Some(max)]), false);
        eq_msg("[MAX, null, MIN]", valid(&[Some(max), None, Some(min)]), false);
    });
    t.test("negative values", || {
        let root = tree("-10, -20, 5, null, -15");
        eq_msg("max_depth", max_depth(root.as_deref()), 3);
        eq_msg("level_order", level_order(root.as_deref()), vec![vec![-10], vec![-20, 5], vec![-15]]);
        eq_msg("diameter", diameter(root.as_deref()), 3);
        eq_msg("lowest_common_ancestor(-15, 5)", lowest_common_ancestor(root.as_deref(), -15, 5), -10);
        eq_msg("lowest_common_ancestor(-15, -20)", lowest_common_ancestor(root.as_deref(), -15, -20), -20);
        eq_msg("is_valid_bst", is_valid_bst(root.as_deref()), true);
    });
    t.test("a chain of 3,000 nodes", || {
        // 3000 at the top, each node the left child of the one above, 1 at the bottom.
        let mut levels = vec![Some(3000)];
        for v in (1..3000).rev() {
            levels.extend([Some(v), None]);
        }
        let root = from_levels(&levels);
        let root = root.as_deref();
        eq_msg("max_depth", max_depth(root), 3000);
        let order = level_order(root);
        eq_msg("number of levels", order.len(), 3000);
        eq_msg("first and last level", (order[0].clone(), order[2999].clone()), (vec![3000], vec![1]));
        eq_msg("diameter", diameter(root), 2999);
        eq_msg("lowest_common_ancestor(1, 2)", lowest_common_ancestor(root, 1, 2), 2);
        eq_msg("lowest_common_ancestor(1, 3000)", lowest_common_ancestor(root, 1, 3000), 3000);
        eq_msg("is_valid_bst", is_valid_bst(root), true);
    });
    t.test("a complete tree of 131,071 nodes within 1 second", || {
        let levels = complete_levels(17, 0);
        let root = from_levels(&levels);
        let root = root.as_deref();
        let (depth, order, diam, lca, valid) = within(1000, "all five functions on 131,071 nodes", || {
            (
                max_depth(root),
                level_order(root),
                diameter(root),
                (lowest_common_ancestor(root, 1, 131071), lowest_common_ancestor(root, 1, 3)),
                is_valid_bst(root),
            )
        });
        eq_msg("max_depth", depth, 17);
        let sizes: Vec<usize> = order.iter().map(Vec::len).collect();
        eq_msg("level sizes", sizes, (0..17).map(|d| 1 << d).collect());
        eq_msg("level_order values", order.concat(), levels.iter().flatten().copied().collect());
        eq_msg("diameter", diam, 32);
        eq_msg("lowest_common_ancestor(1, 131071) and (1, 3)", lca, (65536, 2));
        eq_msg("is_valid_bst", valid, true);
    });
    t.test("a 3,000-node chain above a complete tree within 500 ms", || {
        // 1 at the top, each node the right child of the one above, down to 3000.
        // Under 3000 hangs a complete BST of 262,143 nodes holding 3001 ..= 265143.
        let mut levels = vec![Some(1)];
        for v in 2..=3000 {
            levels.extend([None, Some(v)]);
        }
        levels.push(None);
        levels.extend(complete_levels(18, 3000));
        let root = from_levels(&levels);
        let root = root.as_deref();
        let (diam, valid) = within(500, "diameter and is_valid_bst on 265,143 nodes", || {
            (diameter(root), is_valid_bst(root))
        });
        eq_msg("diameter", diam, 3017);
        eq_msg("is_valid_bst", valid, true);
        eq_msg("max_depth", max_depth(root), 3018);
        let order = level_order(root);
        eq_msg("number of levels", order.len(), 3018);
        eq_msg("level_order values", order.concat(), levels.iter().flatten().copied().collect());
        eq_msg("lowest_common_ancestor(3001, 265143)", lowest_common_ancestor(root, 3001, 265143), 134072);
        eq_msg("lowest_common_ancestor(2999, 265143)", lowest_common_ancestor(root, 2999, 265143), 2999);
    });
    t.run();
}
