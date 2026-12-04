import { eq, run, test, within } from "./dojo.js";
import { diameter, isValidBst, levelOrder, lowestCommonAncestor, maxDepth, TreeNode } from "./solution.js";

type Levels = (number | null)[];

// Builds a tree from level order, where null marks a missing child. The k-th
// non-null entry (counting from 0) has its children at indexes 2k + 1 and 2k + 2.
function tree(levels: Levels): TreeNode | null {
  const nodes = levels.map((v) => (v === null ? null : new TreeNode(v)));
  let k = 0;
  for (const node of nodes) {
    if (node === null) continue;
    node.left = nodes[2 * k + 1] ?? null;
    node.right = nodes[2 * k + 2] ?? null;
    k++;
  }
  return nodes[0] ?? null;
}

// Level order of a complete BST of the given height holding offset + 1 .. offset + 2^height - 1.
function completeLevels(height: number, offset: number): number[] {
  const out: number[] = [];
  for (let d = 0; d < height; d++) {
    const step = 2 ** (height - 1 - d);
    for (let i = 0; i < 2 ** d; i++) out.push(offset + (2 * i + 1) * step);
  }
  return out;
}

const MIN = -2147483648;
const MAX = 2147483647;
const EXAMPLE: Levels = [3, 9, 20, null, null, 15, 7];
const LCA_TREE: Levels = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4];

test("empty tree", () => {
  const root = tree([]);
  eq(maxDepth(root), 0, "maxDepth");
  eq(levelOrder(root), [], "levelOrder");
  eq(diameter(root), 0, "diameter");
  eq(isValidBst(root), true, "isValidBst");
});
test("single node", () => {
  const root = tree([7]);
  eq(maxDepth(root), 1, "maxDepth");
  eq(levelOrder(root), [[7]], "levelOrder");
  eq(diameter(root), 0, "diameter");
  eq(lowestCommonAncestor(root, 7, 7), 7, "lowestCommonAncestor");
  eq(isValidBst(root), true, "isValidBst");
});
test("maxDepth of the example tree", () => {
  eq(maxDepth(tree(EXAMPLE)), 3);
  eq(maxDepth(tree([1, null, 2])), 2);
});
test("levelOrder of the example tree", () => {
  eq(levelOrder(tree(EXAMPLE)), [[3], [9, 20], [15, 7]]);
});
test("levelOrder skips missing children", () => {
  eq(levelOrder(tree([1, 2, 3, 4, null, null, 5, 6])), [[1], [2, 3], [4, 5], [6]]);
});
test("diameter through the root", () => {
  eq(diameter(tree(EXAMPLE)), 3);
  eq(diameter(tree([1, 2, 3, 4, 5])), 3);
  eq(diameter(tree([1, 2])), 1);
});
test("diameter that skips the root", () => {
  // The longest path is 7, 5, 3, 2, 4, 6, 8. The root 1 is not on it.
  eq(diameter(tree([1, 2, null, 3, 4, 5, null, null, 6, 7, null, null, 8])), 6);
});
test("lowestCommonAncestor of two nodes", () => {
  const root = tree(LCA_TREE);
  eq(lowestCommonAncestor(root, 5, 1), 3, "5 and 1");
  eq(lowestCommonAncestor(root, 7, 4), 2, "7 and 4");
  eq(lowestCommonAncestor(root, 6, 4), 5, "6 and 4");
  eq(lowestCommonAncestor(root, 7, 8), 3, "7 and 8");
  eq(lowestCommonAncestor(root, 0, 8), 1, "0 and 8");
  eq(lowestCommonAncestor(tree(EXAMPLE), 15, 7), 20, "15 and 7 in the example tree");
});
test("a node is its own ancestor", () => {
  const root = tree(LCA_TREE);
  eq(lowestCommonAncestor(root, 5, 4), 5, "5 and 4");
  eq(lowestCommonAncestor(root, 7, 2), 2, "7 and 2");
  eq(lowestCommonAncestor(root, 3, 8), 3, "3 and 8");
  eq(lowestCommonAncestor(root, 4, 4), 4, "4 and 4");
});
test("isValidBst accepts a BST", () => {
  eq(isValidBst(tree([8, 3, 10, 1, 6, null, 14, null, null, 4, 7, 13])), true);
  eq(isValidBst(tree([2, 1, 3])), true);
});
test("isValidBst rejects a child on the wrong side", () => {
  eq(isValidBst(tree([2, 3, 1])), false, "[2, 3, 1]");
  eq(isValidBst(tree(EXAMPLE)), false, "the example tree");
});
test("isValidBst checks every ancestor, not just the parent", () => {
  eq(isValidBst(tree([5, 1, 6, null, null, 3, 7])), false, "3 is in the right subtree of 5");
  eq(isValidBst(tree([10, 5, 15, 1, 12])), false, "12 is in the left subtree of 10");
});
test("isValidBst with the 32-bit extremes", () => {
  eq(isValidBst(tree([MAX])), true, "[MAX]");
  eq(isValidBst(tree([MAX, MIN])), true, "[MAX, MIN]");
  eq(isValidBst(tree([MIN, null, MAX])), true, "[MIN, null, MAX]");
  eq(isValidBst(tree([0, MIN, MAX])), true, "[0, MIN, MAX]");
  eq(isValidBst(tree([MIN, MAX])), false, "[MIN, MAX]");
  eq(isValidBst(tree([MAX, null, MIN])), false, "[MAX, null, MIN]");
});
test("negative values", () => {
  const root = tree([-10, -20, 5, null, -15]);
  eq(maxDepth(root), 3, "maxDepth");
  eq(levelOrder(root), [[-10], [-20, 5], [-15]], "levelOrder");
  eq(diameter(root), 3, "diameter");
  eq(lowestCommonAncestor(root, -15, 5), -10, "lowestCommonAncestor(-15, 5)");
  eq(lowestCommonAncestor(root, -15, -20), -20, "lowestCommonAncestor(-15, -20)");
  eq(isValidBst(root), true, "isValidBst");
});
test("a chain of 3,000 nodes", () => {
  // 3000 at the top, each node the left child of the one above, 1 at the bottom.
  const levels: Levels = [3000];
  for (let v = 2999; v >= 1; v--) levels.push(v, null);
  const root = tree(levels);
  eq(maxDepth(root), 3000, "maxDepth");
  const order = levelOrder(root);
  eq(order.length, 3000, "number of levels");
  eq([order[0], order[2999]], [[3000], [1]], "first and last level");
  eq(diameter(root), 2999, "diameter");
  eq(lowestCommonAncestor(root, 1, 2), 2, "lowestCommonAncestor(1, 2)");
  eq(lowestCommonAncestor(root, 1, 3000), 3000, "lowestCommonAncestor(1, 3000)");
  eq(isValidBst(root), true, "isValidBst");
});
test("a complete tree of 131,071 nodes within 1 second", () => {
  const values = completeLevels(17, 0);
  const root = tree(values);
  const r = within(1000, "all five functions on 131,071 nodes", () => ({
    depth: maxDepth(root),
    levels: levelOrder(root),
    diameter: diameter(root),
    lca: [lowestCommonAncestor(root, 1, 131071), lowestCommonAncestor(root, 1, 3)],
    valid: isValidBst(root),
  }));
  eq(r.depth, 17, "maxDepth");
  eq(
    r.levels.map((level) => level.length),
    Array.from({ length: 17 }, (_, d) => 2 ** d),
    "level sizes",
  );
  eq(r.levels.flat(), values, "levelOrder values");
  eq(r.diameter, 32, "diameter");
  eq(r.lca, [65536, 2], "lowestCommonAncestor(1, 131071) and (1, 3)");
  eq(r.valid, true, "isValidBst");
});
test("a 3,000-node chain above a complete tree within 500 ms", () => {
  // 1 at the top, each node the right child of the one above, down to 3000.
  // Under 3000 hangs a complete BST of 262,143 nodes holding 3001 .. 265143.
  const chain: Levels = [1];
  for (let v = 2; v <= 3000; v++) chain.push(null, v);
  const levels: Levels = [...chain, null, ...completeLevels(18, 3000)];
  const root = tree(levels);
  const [diam, valid] = within(500, "diameter and isValidBst on 265,143 nodes", () => {
    return [diameter(root), isValidBst(root)] as const;
  });
  eq(diam, 3017, "diameter");
  eq(valid, true, "isValidBst");
  eq(maxDepth(root), 3018, "maxDepth");
  const order = levelOrder(root);
  eq(order.length, 3018, "number of levels");
  eq(order.flat(), levels.filter((v) => v !== null), "levelOrder values");
  eq(lowestCommonAncestor(root, 3001, 265143), 134072, "lowestCommonAncestor(3001, 265143)");
  eq(lowestCommonAncestor(root, 2999, 265143), 2999, "lowestCommonAncestor(2999, 265143)");
});

await run();
