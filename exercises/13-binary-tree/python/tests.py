from __future__ import annotations

from itertools import accumulate

from dojo import eq, run_tests, test, within
from solution import TreeNode, diameter, is_valid_bst, level_order, lowest_common_ancestor, max_depth


def tree(levels: list[int | None]) -> TreeNode | None:
    """Builds a tree from level order, where None marks a missing child. The
    k-th non-None entry (counting from 0) has its children at indexes 2k + 1
    and 2k + 2."""
    # rank[i] is the number of non-None entries before index i.
    rank = list(accumulate((v is not None for v in levels), initial=0))

    def build(i: int) -> TreeNode | None:
        if i >= len(levels):
            return None
        v = levels[i]
        if v is None:
            return None
        k = rank[i]
        return TreeNode(v, build(2 * k + 1), build(2 * k + 2))

    return build(0)


def complete_levels(height: int, offset: int) -> list[int]:
    """Level order of a complete BST of the given height holding
    offset + 1 .. offset + 2**height - 1."""
    return [offset + (2 * i + 1) * 2 ** (height - 1 - d) for d in range(height) for i in range(2**d)]


def flatten(levels: list[list[int]]) -> list[int]:
    return [v for level in levels for v in level]


MIN = -(2**31)
MAX = 2**31 - 1
EXAMPLE: list[int | None] = [3, 9, 20, None, None, 15, 7]
LCA_TREE: list[int | None] = [3, 5, 1, 6, 2, 0, 8, None, None, 7, 4]


def empty_tree() -> None:
    root = tree([])
    eq(max_depth(root), 0, "max_depth")
    eq(level_order(root), [], "level_order")
    eq(diameter(root), 0, "diameter")
    eq(is_valid_bst(root), True, "is_valid_bst")


def single_node() -> None:
    root = tree([7])
    eq(max_depth(root), 1, "max_depth")
    eq(level_order(root), [[7]], "level_order")
    eq(diameter(root), 0, "diameter")
    eq(lowest_common_ancestor(root, 7, 7), 7, "lowest_common_ancestor")
    eq(is_valid_bst(root), True, "is_valid_bst")


def max_depth_example() -> None:
    eq(max_depth(tree(EXAMPLE)), 3)
    eq(max_depth(tree([1, None, 2])), 2)


def level_order_example() -> None:
    eq(level_order(tree(EXAMPLE)), [[3], [9, 20], [15, 7]])


def level_order_gaps() -> None:
    eq(level_order(tree([1, 2, 3, 4, None, None, 5, 6])), [[1], [2, 3], [4, 5], [6]])


def diameter_through_root() -> None:
    eq(diameter(tree(EXAMPLE)), 3)
    eq(diameter(tree([1, 2, 3, 4, 5])), 3)
    eq(diameter(tree([1, 2])), 1)


def diameter_skips_root() -> None:
    # The longest path is 7, 5, 3, 2, 4, 6, 8. The root 1 is not on it.
    eq(diameter(tree([1, 2, None, 3, 4, 5, None, None, 6, 7, None, None, 8])), 6)


def lca_two_nodes() -> None:
    root = tree(LCA_TREE)
    eq(lowest_common_ancestor(root, 5, 1), 3, "5 and 1")
    eq(lowest_common_ancestor(root, 7, 4), 2, "7 and 4")
    eq(lowest_common_ancestor(root, 6, 4), 5, "6 and 4")
    eq(lowest_common_ancestor(root, 7, 8), 3, "7 and 8")
    eq(lowest_common_ancestor(root, 0, 8), 1, "0 and 8")
    eq(lowest_common_ancestor(tree(EXAMPLE), 15, 7), 20, "15 and 7 in the example tree")


def lca_own_ancestor() -> None:
    root = tree(LCA_TREE)
    eq(lowest_common_ancestor(root, 5, 4), 5, "5 and 4")
    eq(lowest_common_ancestor(root, 7, 2), 2, "7 and 2")
    eq(lowest_common_ancestor(root, 3, 8), 3, "3 and 8")
    eq(lowest_common_ancestor(root, 4, 4), 4, "4 and 4")


def bst_accepts() -> None:
    eq(is_valid_bst(tree([8, 3, 10, 1, 6, None, 14, None, None, 4, 7, 13])), True)
    eq(is_valid_bst(tree([2, 1, 3])), True)


def bst_wrong_side() -> None:
    eq(is_valid_bst(tree([2, 3, 1])), False, "[2, 3, 1]")
    eq(is_valid_bst(tree(EXAMPLE)), False, "the example tree")


def bst_every_ancestor() -> None:
    eq(is_valid_bst(tree([5, 1, 6, None, None, 3, 7])), False, "3 is in the right subtree of 5")
    eq(is_valid_bst(tree([10, 5, 15, 1, 12])), False, "12 is in the left subtree of 10")


def bst_extremes() -> None:
    eq(is_valid_bst(tree([MAX])), True, "[MAX]")
    eq(is_valid_bst(tree([MAX, MIN])), True, "[MAX, MIN]")
    eq(is_valid_bst(tree([MIN, None, MAX])), True, "[MIN, None, MAX]")
    eq(is_valid_bst(tree([0, MIN, MAX])), True, "[0, MIN, MAX]")
    eq(is_valid_bst(tree([MIN, MAX])), False, "[MIN, MAX]")
    eq(is_valid_bst(tree([MAX, None, MIN])), False, "[MAX, None, MIN]")


def negative_values() -> None:
    root = tree([-10, -20, 5, None, -15])
    eq(max_depth(root), 3, "max_depth")
    eq(level_order(root), [[-10], [-20, 5], [-15]], "level_order")
    eq(diameter(root), 3, "diameter")
    eq(lowest_common_ancestor(root, -15, 5), -10, "lowest_common_ancestor(-15, 5)")
    eq(lowest_common_ancestor(root, -15, -20), -20, "lowest_common_ancestor(-15, -20)")
    eq(is_valid_bst(root), True, "is_valid_bst")


def chain() -> None:
    # 3000 at the top, each node the left child of the one above, 1 at the bottom.
    levels: list[int | None] = [3000]
    for v in range(2999, 0, -1):
        levels += [v, None]
    root = tree(levels)
    eq(max_depth(root), 3000, "max_depth")
    order = level_order(root)
    eq(len(order), 3000, "number of levels")
    eq([order[0], order[2999]], [[3000], [1]], "first and last level")
    eq(diameter(root), 2999, "diameter")
    eq(lowest_common_ancestor(root, 1, 2), 2, "lowest_common_ancestor(1, 2)")
    eq(lowest_common_ancestor(root, 1, 3000), 3000, "lowest_common_ancestor(1, 3000)")
    eq(is_valid_bst(root), True, "is_valid_bst")


def complete_tree() -> None:
    values = complete_levels(17, 0)
    root = tree(list(values))

    def all_five() -> tuple[int, list[list[int]], int, list[int], bool]:
        lca = [lowest_common_ancestor(root, 1, 131071), lowest_common_ancestor(root, 1, 3)]
        return max_depth(root), level_order(root), diameter(root), lca, is_valid_bst(root)

    depth, levels, diam, lca, valid = within(1000, "all five functions on 131,071 nodes", all_five)
    eq(depth, 17, "max_depth")
    eq([len(level) for level in levels], [2**d for d in range(17)], "level sizes")
    eq(flatten(levels), values, "level_order values")
    eq(diam, 32, "diameter")
    eq(lca, [65536, 2], "lowest_common_ancestor(1, 131071) and (1, 3)")
    eq(valid, True, "is_valid_bst")


def broom() -> None:
    # 1 at the top, each node the right child of the one above, down to 3000.
    # Under 3000 hangs a complete BST of 262,143 nodes holding 3001 .. 265143.
    levels: list[int | None] = [1]
    for v in range(2, 3001):
        levels += [None, v]
    levels += [None, *complete_levels(18, 3000)]
    root = tree(levels)
    # level_order is timed here too: list.pop(0) as a queue is O(n) per pop.
    diam, valid, order = within(
        500,
        "diameter, is_valid_bst and level_order on 265,143 nodes",
        lambda: (diameter(root), is_valid_bst(root), level_order(root)),
    )
    eq(diam, 3017, "diameter")
    eq(valid, True, "is_valid_bst")
    eq(len(order), 3018, "number of levels")
    eq(max_depth(root), 3018, "max_depth")
    eq(flatten(order), [v for v in levels if v is not None], "level_order values")
    eq(lowest_common_ancestor(root, 3001, 265143), 134072, "lowest_common_ancestor(3001, 265143)")
    eq(lowest_common_ancestor(root, 2999, 265143), 2999, "lowest_common_ancestor(2999, 265143)")


test("empty tree", empty_tree)
test("single node", single_node)
test("maxDepth of the example tree", max_depth_example)
test("levelOrder of the example tree", level_order_example)
test("levelOrder skips missing children", level_order_gaps)
test("diameter through the root", diameter_through_root)
test("diameter that skips the root", diameter_skips_root)
test("lowestCommonAncestor of two nodes", lca_two_nodes)
test("a node is its own ancestor", lca_own_ancestor)
test("isValidBst accepts a BST", bst_accepts)
test("isValidBst rejects a child on the wrong side", bst_wrong_side)
test("isValidBst checks every ancestor, not just the parent", bst_every_ancestor)
test("isValidBst with the 32-bit extremes", bst_extremes)
test("negative values", negative_values)
test("a chain of 3,000 nodes", chain)
test("a complete tree of 131,071 nodes within 1 second", complete_tree)
test("a 3,000-node chain above a complete tree within 500 ms", broom)

run_tests()
