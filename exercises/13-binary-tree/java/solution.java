import java.util.ArrayList;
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
    static int maxDepth(Node root) {
        if (root == null) {
            return 0;
        }
        return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
    }

    static List<List<Integer>> levelOrder(Node root) {
        List<List<Integer>> levels = new ArrayList<>();
        List<Node> level = root == null ? List.of() : List.of(root);
        while (!level.isEmpty()) {
            List<Integer> values = new ArrayList<>(level.size());
            List<Node> next = new ArrayList<>();
            for (Node node : level) {
                values.add(node.val);
                if (node.left != null) {
                    next.add(node.left);
                }
                if (node.right != null) {
                    next.add(node.right);
                }
            }
            levels.add(values);
            level = next;
        }
        return levels;
    }

    /** A subtree's height in nodes and its longest path in edges. */
    private record Span(int height, int diameter) {}

    static int diameter(Node root) {
        return span(root).diameter();
    }

    private static Span span(Node node) {
        if (node == null) {
            return new Span(0, 0);
        }
        Span left = span(node.left);
        Span right = span(node.right);
        // The longest path through this node has left height + right height edges.
        int through = left.height() + right.height();
        return new Span(
                1 + Math.max(left.height(), right.height()),
                Math.max(through, Math.max(left.diameter(), right.diameter())));
    }

    static int lowestCommonAncestor(Node root, int p, int q) {
        Node found = findAncestor(root, p, q);
        if (found == null) {
            throw new IllegalArgumentException(p + " and " + q + " must both be in the tree");
        }
        return found.val;
    }

    /** The ancestor if both p and q are under node, otherwise whichever of them it found, otherwise null. */
    private static Node findAncestor(Node node, int p, int q) {
        if (node == null || node.val == p || node.val == q) {
            return node;
        }
        Node left = findAncestor(node.left, p, q);
        Node right = findAncestor(node.right, p, q);
        if (left != null && right != null) {
            return node;
        }
        return left != null ? left : right;
    }

    static boolean isValidBst(Node root) {
        return inRange(root, Long.MIN_VALUE, Long.MAX_VALUE);
    }

    /** Every value under node must be strictly between low and high. Long bounds sit outside every int. */
    private static boolean inRange(Node node, long low, long high) {
        if (node == null) {
            return true;
        }
        if (node.val <= low || node.val >= high) {
            return false;
        }
        return inRange(node.left, low, node.val) && inRange(node.right, node.val, high);
    }
}
