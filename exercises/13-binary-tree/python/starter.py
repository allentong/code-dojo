from __future__ import annotations

from dataclasses import dataclass


# eq=False: nodes compare and hash by identity, so they can be dict keys.
@dataclass(frozen=True, eq=False)
class TreeNode:
    """A binary tree node. None is the empty tree."""

    val: int
    left: TreeNode | None = None
    right: TreeNode | None = None


def max_depth(root: TreeNode | None) -> int:
    """Number of nodes on the longest root-to-leaf path. The empty tree has
    depth 0."""
    raise NotImplementedError("TODO: implement max_depth")


def level_order(root: TreeNode | None) -> list[list[int]]:
    """The values level by level, each level left to right."""
    raise NotImplementedError("TODO: implement level_order")


def diameter(root: TreeNode | None) -> int:
    """Number of edges on the longest path between any two nodes."""
    raise NotImplementedError("TODO: implement diameter")


def lowest_common_ancestor(root: TreeNode | None, p: int, q: int) -> int:
    """Value of the deepest node with both p and q in its subtree. Both are
    in the tree."""
    raise NotImplementedError("TODO: implement lowest_common_ancestor")


def is_valid_bst(root: TreeNode | None) -> bool:
    """True when every left subtree holds smaller values and every right
    subtree larger ones."""
    raise NotImplementedError("TODO: implement is_valid_bst")
