// A binary tree node. `null` is the empty tree.
export class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;

  constructor(val: number, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

// Number of nodes on the longest root-to-leaf path. The empty tree has depth 0.
export function maxDepth(root: TreeNode | null): number {
  throw new Error("TODO: implement maxDepth");
}

// The values level by level, each level left to right.
export function levelOrder(root: TreeNode | null): number[][] {
  throw new Error("TODO: implement levelOrder");
}

// Number of edges on the longest path between any two nodes.
export function diameter(root: TreeNode | null): number {
  throw new Error("TODO: implement diameter");
}

// Value of the deepest node with both p and q in its subtree. Both are in the tree.
export function lowestCommonAncestor(root: TreeNode | null, p: number, q: number): number {
  throw new Error("TODO: implement lowestCommonAncestor");
}

// True when every left subtree holds smaller values and every right subtree larger ones.
export function isValidBst(root: TreeNode | null): boolean {
  throw new Error("TODO: implement isValidBst");
}
