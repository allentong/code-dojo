import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

public class Main extends Dojo {
    /**
     * Builds a tree from level order, where null marks a missing child. The k-th
     * non-null entry (counting from 0) has its children at indexes 2k + 1 and 2k + 2.
     */
    static Node tree(Integer... levels) {
        Node[] nodes = new Node[levels.length];
        for (int i = 0; i < levels.length; i++) {
            if (levels[i] != null) {
                nodes[i] = new Node(levels[i]);
            }
        }
        int k = 0;
        for (Node node : nodes) {
            if (node == null) {
                continue;
            }
            node.left = 2 * k + 1 < nodes.length ? nodes[2 * k + 1] : null;
            node.right = 2 * k + 2 < nodes.length ? nodes[2 * k + 2] : null;
            k++;
        }
        return nodes.length == 0 ? null : nodes[0];
    }

    static Node tree(List<Integer> levels) {
        return tree(levels.toArray(Integer[]::new));
    }

    /** Level order of a complete BST of the given height holding offset + 1 .. offset + 2^height - 1. */
    static List<Integer> completeLevels(int height, int offset) {
        List<Integer> out = new ArrayList<>();
        for (int d = 0; d < height; d++) {
            int step = 1 << (height - 1 - d);
            for (int i = 0; i < 1 << d; i++) {
                out.add(offset + (2 * i + 1) * step);
            }
        }
        return out;
    }

    static List<Integer> flatten(List<List<Integer>> levels) {
        return levels.stream().flatMap(List::stream).toList();
    }

    static final Integer[] EXAMPLE = {3, 9, 20, null, null, 15, 7};
    static final Integer[] LCA_TREE = {3, 5, 1, 6, 2, 0, 8, null, null, 7, 4};
    static final int MIN = Integer.MIN_VALUE;
    static final int MAX = Integer.MAX_VALUE;

    record Results(int depth, List<List<Integer>> levels, int diameter, List<Integer> lca, boolean valid) {}

    public static void main(String[] args) {
        test("empty tree", () -> {
            Node root = tree();
            eq("maxDepth", Solution.maxDepth(root), 0);
            eq("levelOrder", Solution.levelOrder(root), List.of());
            eq("diameter", Solution.diameter(root), 0);
            eq("isValidBst", Solution.isValidBst(root), true);
        });
        test("single node", () -> {
            Node root = tree(7);
            eq("maxDepth", Solution.maxDepth(root), 1);
            eq("levelOrder", Solution.levelOrder(root), List.of(List.of(7)));
            eq("diameter", Solution.diameter(root), 0);
            eq("lowestCommonAncestor", Solution.lowestCommonAncestor(root, 7, 7), 7);
            eq("isValidBst", Solution.isValidBst(root), true);
        });
        test("maxDepth of the example tree", () -> {
            eq(Solution.maxDepth(tree(EXAMPLE)), 3);
            eq(Solution.maxDepth(tree(1, null, 2)), 2);
        });
        test("levelOrder of the example tree", () -> {
            eq(Solution.levelOrder(tree(EXAMPLE)), List.of(List.of(3), List.of(9, 20), List.of(15, 7)));
        });
        test("levelOrder skips missing children", () -> {
            eq(Solution.levelOrder(tree(1, 2, 3, 4, null, null, 5, 6)),
                    List.of(List.of(1), List.of(2, 3), List.of(4, 5), List.of(6)));
        });
        test("diameter through the root", () -> {
            eq(Solution.diameter(tree(EXAMPLE)), 3);
            eq(Solution.diameter(tree(1, 2, 3, 4, 5)), 3);
            eq(Solution.diameter(tree(1, 2)), 1);
        });
        test("diameter that skips the root", () -> {
            // The longest path is 7, 5, 3, 2, 4, 6, 8. The root 1 is not on it.
            eq(Solution.diameter(tree(1, 2, null, 3, 4, 5, null, null, 6, 7, null, null, 8)), 6);
        });
        test("lowestCommonAncestor of two nodes", () -> {
            Node root = tree(LCA_TREE);
            eq("5 and 1", Solution.lowestCommonAncestor(root, 5, 1), 3);
            eq("7 and 4", Solution.lowestCommonAncestor(root, 7, 4), 2);
            eq("6 and 4", Solution.lowestCommonAncestor(root, 6, 4), 5);
            eq("7 and 8", Solution.lowestCommonAncestor(root, 7, 8), 3);
            eq("0 and 8", Solution.lowestCommonAncestor(root, 0, 8), 1);
            eq("15 and 7 in the example tree", Solution.lowestCommonAncestor(tree(EXAMPLE), 15, 7), 20);
        });
        test("a node is its own ancestor", () -> {
            Node root = tree(LCA_TREE);
            eq("5 and 4", Solution.lowestCommonAncestor(root, 5, 4), 5);
            eq("7 and 2", Solution.lowestCommonAncestor(root, 7, 2), 2);
            eq("3 and 8", Solution.lowestCommonAncestor(root, 3, 8), 3);
            eq("4 and 4", Solution.lowestCommonAncestor(root, 4, 4), 4);
        });
        test("isValidBst accepts a BST", () -> {
            eq(Solution.isValidBst(tree(8, 3, 10, 1, 6, null, 14, null, null, 4, 7, 13)), true);
            eq(Solution.isValidBst(tree(2, 1, 3)), true);
        });
        test("isValidBst rejects a child on the wrong side", () -> {
            eq("[2, 3, 1]", Solution.isValidBst(tree(2, 3, 1)), false);
            eq("the example tree", Solution.isValidBst(tree(EXAMPLE)), false);
        });
        test("isValidBst checks every ancestor, not just the parent", () -> {
            eq("3 is in the right subtree of 5", Solution.isValidBst(tree(5, 1, 6, null, null, 3, 7)), false);
            eq("12 is in the left subtree of 10", Solution.isValidBst(tree(10, 5, 15, 1, 12)), false);
        });
        test("isValidBst with the 32-bit extremes", () -> {
            eq("[MAX]", Solution.isValidBst(tree(MAX)), true);
            eq("[MAX, MIN]", Solution.isValidBst(tree(MAX, MIN)), true);
            eq("[MIN, null, MAX]", Solution.isValidBst(tree(MIN, null, MAX)), true);
            eq("[0, MIN, MAX]", Solution.isValidBst(tree(0, MIN, MAX)), true);
            eq("[MIN, MAX]", Solution.isValidBst(tree(MIN, MAX)), false);
            eq("[MAX, null, MIN]", Solution.isValidBst(tree(MAX, null, MIN)), false);
        });
        test("negative values", () -> {
            Node root = tree(-10, -20, 5, null, -15);
            eq("maxDepth", Solution.maxDepth(root), 3);
            eq("levelOrder", Solution.levelOrder(root), List.of(List.of(-10), List.of(-20, 5), List.of(-15)));
            eq("diameter", Solution.diameter(root), 3);
            eq("lowestCommonAncestor(-15, 5)", Solution.lowestCommonAncestor(root, -15, 5), -10);
            eq("lowestCommonAncestor(-15, -20)", Solution.lowestCommonAncestor(root, -15, -20), -20);
            eq("isValidBst", Solution.isValidBst(root), true);
        });
        test("a chain of 3,000 nodes", () -> {
            // 3000 at the top, each node the left child of the one above, 1 at the bottom.
            List<Integer> levels = new ArrayList<>(List.of(3000));
            for (int v = 2999; v >= 1; v--) {
                levels.add(v);
                levels.add(null);
            }
            Node root = tree(levels);
            eq("maxDepth", Solution.maxDepth(root), 3000);
            List<List<Integer>> order = Solution.levelOrder(root);
            eq("number of levels", order.size(), 3000);
            eq("first and last level", List.of(order.get(0), order.get(2999)), List.of(List.of(3000), List.of(1)));
            eq("diameter", Solution.diameter(root), 2999);
            eq("lowestCommonAncestor(1, 2)", Solution.lowestCommonAncestor(root, 1, 2), 2);
            eq("lowestCommonAncestor(1, 3000)", Solution.lowestCommonAncestor(root, 1, 3000), 3000);
            eq("isValidBst", Solution.isValidBst(root), true);
        });
        test("a complete tree of 131,071 nodes within 1 second", () -> {
            List<Integer> levels = completeLevels(17, 0);
            Node root = tree(levels);
            Results[] r = new Results[1];
            within(1000, "all five functions on 131,071 nodes", () -> {
                r[0] = new Results(
                        Solution.maxDepth(root),
                        Solution.levelOrder(root),
                        Solution.diameter(root),
                        List.of(Solution.lowestCommonAncestor(root, 1, 131071), Solution.lowestCommonAncestor(root, 1, 3)),
                        Solution.isValidBst(root));
            });
            eq("maxDepth", r[0].depth(), 17);
            List<Integer> sizes = r[0].levels().stream().map(List::size).toList();
            List<Integer> want = new ArrayList<>();
            for (int d = 0; d < 17; d++) {
                want.add(1 << d);
            }
            eq("level sizes", sizes, want);
            eq("levelOrder values", flatten(r[0].levels()), levels);
            eq("diameter", r[0].diameter(), 32);
            eq("lowestCommonAncestor(1, 131071) and (1, 3)", r[0].lca(), List.of(65536, 2));
            eq("isValidBst", r[0].valid(), true);
        });
        test("a 3,000-node chain above a complete tree within 500 ms", () -> {
            // 1 at the top, each node the right child of the one above, down to 3000.
            // Under 3000 hangs a complete BST of 262,143 nodes holding 3001 .. 265143.
            List<Integer> levels = new ArrayList<>(List.of(1));
            for (int v = 2; v <= 3000; v++) {
                levels.add(null);
                levels.add(v);
            }
            levels.add(null);
            levels.addAll(completeLevels(18, 3000));
            Node root = tree(levels);
            int[] diameter = new int[1];
            boolean[] valid = new boolean[1];
            within(500, "diameter and isValidBst on 265,143 nodes", () -> {
                diameter[0] = Solution.diameter(root);
                valid[0] = Solution.isValidBst(root);
            });
            eq("diameter", diameter[0], 3017);
            eq("isValidBst", valid[0], true);
            eq("maxDepth", Solution.maxDepth(root), 3018);
            List<List<Integer>> order = Solution.levelOrder(root);
            eq("number of levels", order.size(), 3018);
            eq("levelOrder values", flatten(order), levels.stream().filter(Objects::nonNull).toList());
            eq("lowestCommonAncestor(3001, 265143)", Solution.lowestCommonAncestor(root, 3001, 265143), 134072);
            eq("lowestCommonAncestor(2999, 265143)", Solution.lowestCommonAncestor(root, 2999, 265143), 2999);
        });
        runTests();
    }
}
