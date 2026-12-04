from __future__ import annotations

import math
from dataclasses import dataclass


# eq=False: nodes compare and hash by identity, so they can be dict keys.
@dataclass(frozen=True, eq=False)
class TreeNode:
    """A binary tree node. None is the empty tree."""

    val: int
    left: TreeNode | None = None
    right: TreeNode | None = None


def max_depth(root: TreeNode | None) -> int:
    if root is None:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))


def level_order(root: TreeNode | None) -> list[list[int]]:
    levels: list[list[int]] = []
    level = [root] if root is not None else []
    while level:
        levels.append([node.val for node in level])
        level = [child for node in level for child in (node.left, node.right) if child is not None]
    return levels


def diameter(root: TreeNode | None) -> int:
    best = 0

    def height(node: TreeNode | None) -> int:
        """The subtree's height in nodes. The longest path through `node`
        has left height + right height edges."""
        nonlocal best
        if node is None:
            return 0
        left = height(node.left)
        right = height(node.right)
        best = max(best, left + right)
        return 1 + max(left, right)

    height(root)
    return best


def lowest_common_ancestor(root: TreeNode | None, p: int, q: int) -> int:
    found = _find_ancestor(root, p, q)
    if found is None:
        raise ValueError(f"{p} and {q} must both be in the tree")
    return found.val


def _find_ancestor(node: TreeNode | None, p: int, q: int) -> TreeNode | None:
    """The ancestor if both p and q are under `node`, otherwise whichever of
    them it found, otherwise None."""
    if node is None or node.val == p or node.val == q:
        return node
    left = _find_ancestor(node.left, p, q)
    right = _find_ancestor(node.right, p, q)
    if left is not None and right is not None:
        return node
    return left if left is not None else right


def is_valid_bst(root: TreeNode | None) -> bool:
    return _in_range(root, -math.inf, math.inf)


def _in_range(node: TreeNode | None, low: float, high: float) -> bool:
    """Every value under `node` must be strictly between `low` and `high`."""
    if node is None:
        return True
    if not low < node.val < high:
        return False
    return _in_range(node.left, low, node.val) and _in_range(node.right, node.val, high)
