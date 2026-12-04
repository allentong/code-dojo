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

export function maxDepth(root: TreeNode | null): number {
  if (root === null) return 0;
  return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
}

export function levelOrder(root: TreeNode | null): number[][] {
  const levels: number[][] = [];
  let level = root === null ? [] : [root];
  while (level.length > 0) {
    levels.push(level.map((node) => node.val));
    const next: TreeNode[] = [];
    for (const node of level) {
      if (node.left !== null) next.push(node.left);
      if (node.right !== null) next.push(node.right);
    }
    level = next;
  }
  return levels;
}

export function diameter(root: TreeNode | null): number {
  let best = 0;
  // Returns the subtree's height in nodes. The longest path through `node`
  // has left height + right height edges.
  const height = (node: TreeNode | null): number => {
    if (node === null) return 0;
    const left = height(node.left);
    const right = height(node.right);
    best = Math.max(best, left + right);
    return 1 + Math.max(left, right);
  };
  height(root);
  return best;
}

export function lowestCommonAncestor(root: TreeNode | null, p: number, q: number): number {
  const found = findAncestor(root, p, q);
  if (found === null) throw new Error(`${p} and ${q} must both be in the tree`);
  return found.val;
}

// The ancestor if both p and q are under `node`, otherwise whichever of them it
// found, otherwise null.
function findAncestor(node: TreeNode | null, p: number, q: number): TreeNode | null {
  if (node === null || node.val === p || node.val === q) return node;
  const left = findAncestor(node.left, p, q);
  const right = findAncestor(node.right, p, q);
  if (left !== null && right !== null) return node;
  return left ?? right;
}

export function isValidBst(root: TreeNode | null): boolean {
  return inRange(root, -Infinity, Infinity);
}

// Every value under `node` must be strictly between `low` and `high`.
function inRange(node: TreeNode | null, low: number, high: number): boolean {
  if (node === null) return true;
  if (node.val <= low || node.val >= high) return false;
  return inRange(node.left, low, node.val) && inRange(node.right, node.val, high);
}
