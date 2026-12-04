import java.util.List;

/** A binary tree node. null is the empty tree. */
final class Node {
    int val;
    Node left, right;

    Node(int val) {
        this.val = val;
    }

    Node(int val, Node left, Node right) {
        this.val = val;
        this.left = left;
        this.right = right;
    }
}

final class Solution {
    /** Number of nodes on the longest root-to-leaf path. The empty tree has depth 0. */
    static int maxDepth(Node root) {
        throw new UnsupportedOperationException("TODO: implement maxDepth");
    }

    /** The values level by level, each level left to right. */
    static List<List<Integer>> levelOrder(Node root) {
        throw new UnsupportedOperationException("TODO: implement levelOrder");
    }

    /** Number of edges on the longest path between any two nodes. */
    static int diameter(Node root) {
        throw new UnsupportedOperationException("TODO: implement diameter");
    }

    /** Value of the deepest node with both p and q in its subtree. Both are in the tree. */
    static int lowestCommonAncestor(Node root, int p, int q) {
        throw new UnsupportedOperationException("TODO: implement lowestCommonAncestor");
    }

    /** True when every left subtree holds smaller values and every right subtree larger ones. */
    static boolean isValidBst(Node root) {
        throw new UnsupportedOperationException("TODO: implement isValidBst");
    }
}
