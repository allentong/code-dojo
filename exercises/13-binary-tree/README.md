# Binary trees

Comment threads, org charts and category menus are all trees, and the same five questions about them come up again and again. Write each one as a single pass over the tree.

A node holds an integer value and an optional left and right child. The empty tree is `null` (`None`, `nil`, `Leaf`). Values in a tree are unique.

| Function | Returns |
|---|---|
| `maxDepth(root)` | The number of nodes on the longest path from the root down to a leaf. The empty tree has depth 0. |
| `levelOrder(root)` | The values level by level, each level left to right. The empty tree gives an empty list. |
| `diameter(root)` | The number of edges on the longest path between any two nodes. The path doesn't have to pass through the root. The empty tree and a single node give 0. |
| `lowestCommonAncestor(root, p, q)` | The value of the deepest node that has both `p` and `q` in its subtree. `p` and `q` are always in the tree. A node counts as its own ancestor, so if `p` is above `q` the answer is `p`. |
| `isValidBst(root)` | True when every node's value is greater than every value in its left subtree and less than every value in its right subtree. The empty tree is valid. |

The tests write trees in level order, with `null` for a missing child. `[3, 9, 20, null, null, 15, 7]` is this tree:

```
    3
   / \
  9   20
     /  \
    15   7
```

| Call | Result |
|---|---|
| `maxDepth` | `3` |
| `levelOrder` | `[[3], [9, 20], [15, 7]]` |
| `diameter` | `3`, for example 9, 3, 20, 15 |
| `lowestCommonAncestor(15, 7)` | `20` |
| `lowestCommonAncestor(9, 7)` | `3` |
| `lowestCommonAncestor(20, 7)` | `20` |
| `isValidBst` | `false`: 9 is in the left subtree of 3 |

Checking only a node's direct children isn't enough for `isValidBst`. In `[5, 1, 6, null, null, 3, 7]`, 3 is a fine left child of 6 but sits in the right subtree of 5, so the tree is not a BST. Values can be the smallest and largest 32-bit integers, and a tree holding them can still be valid.

Trees have up to about 265,000 nodes and can be about 3,000 levels deep. Recursion is fine at that depth. Every function should be O(n). The last test hangs a 3,000-node chain above a complete tree of 262,143 nodes, so recomputing a subtree's height, minimum or maximum at every node won't finish in time.
