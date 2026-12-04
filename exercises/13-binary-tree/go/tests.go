package main

import "math"

func main() {
	// null marks a missing child in a level-order list.
	const null = math.MinInt

	// tree builds a tree from level order. The k-th non-null entry (counting
	// from 0) has its children at indexes 2k+1 and 2k+2.
	tree := func(levels ...int) *Node {
		nodes := make([]*Node, len(levels))
		for i, v := range levels {
			if v != null {
				nodes[i] = &Node{Val: v}
			}
		}
		at := func(i int) *Node {
			if i < len(nodes) {
				return nodes[i]
			}
			return nil
		}
		k := 0
		for _, n := range nodes {
			if n == nil {
				continue
			}
			n.Left, n.Right = at(2*k+1), at(2*k+2)
			k++
		}
		return at(0)
	}

	// completeLevels returns the level order of a complete BST of the given
	// height holding offset+1 .. offset+2^height-1.
	completeLevels := func(height, offset int) []int {
		var out []int
		for d := range height {
			step := 1 << (height - 1 - d)
			for i := range 1 << d {
				out = append(out, offset+(2*i+1)*step)
			}
		}
		return out
	}

	flatten := func(levels [][]int) []int {
		var out []int
		for _, level := range levels {
			out = append(out, level...)
		}
		return out
	}

	without := func(levels []int, skip int) []int {
		var out []int
		for _, v := range levels {
			if v != skip {
				out = append(out, v)
			}
		}
		return out
	}

	example := []int{3, 9, 20, null, null, 15, 7}
	lcaTree := []int{3, 5, 1, 6, 2, 0, 8, null, null, 7, 4}

	Test("empty tree", func() {
		root := tree()
		EqualMsg("MaxDepth", MaxDepth(root), 0)
		EqualMsg("LevelOrder", LevelOrder(root), [][]int{})
		EqualMsg("Diameter", Diameter(root), 0)
		EqualMsg("IsValidBST", IsValidBST(root), true)
	})
	Test("single node", func() {
		root := tree(7)
		EqualMsg("MaxDepth", MaxDepth(root), 1)
		EqualMsg("LevelOrder", LevelOrder(root), [][]int{{7}})
		EqualMsg("Diameter", Diameter(root), 0)
		EqualMsg("LowestCommonAncestor", LowestCommonAncestor(root, 7, 7), 7)
		EqualMsg("IsValidBST", IsValidBST(root), true)
	})
	Test("maxDepth of the example tree", func() {
		Equal(MaxDepth(tree(example...)), 3)
		Equal(MaxDepth(tree(1, null, 2)), 2)
	})
	Test("levelOrder of the example tree", func() {
		Equal(LevelOrder(tree(example...)), [][]int{{3}, {9, 20}, {15, 7}})
	})
	Test("levelOrder skips missing children", func() {
		Equal(LevelOrder(tree(1, 2, 3, 4, null, null, 5, 6)), [][]int{{1}, {2, 3}, {4, 5}, {6}})
	})
	Test("diameter through the root", func() {
		Equal(Diameter(tree(example...)), 3)
		Equal(Diameter(tree(1, 2, 3, 4, 5)), 3)
		Equal(Diameter(tree(1, 2)), 1)
	})
	Test("diameter that skips the root", func() {
		// The longest path is 7, 5, 3, 2, 4, 6, 8. The root 1 is not on it.
		Equal(Diameter(tree(1, 2, null, 3, 4, 5, null, null, 6, 7, null, null, 8)), 6)
	})
	Test("lowestCommonAncestor of two nodes", func() {
		root := tree(lcaTree...)
		EqualMsg("5 and 1", LowestCommonAncestor(root, 5, 1), 3)
		EqualMsg("7 and 4", LowestCommonAncestor(root, 7, 4), 2)
		EqualMsg("6 and 4", LowestCommonAncestor(root, 6, 4), 5)
		EqualMsg("7 and 8", LowestCommonAncestor(root, 7, 8), 3)
		EqualMsg("0 and 8", LowestCommonAncestor(root, 0, 8), 1)
		EqualMsg("15 and 7 in the example tree", LowestCommonAncestor(tree(example...), 15, 7), 20)
	})
	Test("a node is its own ancestor", func() {
		root := tree(lcaTree...)
		EqualMsg("5 and 4", LowestCommonAncestor(root, 5, 4), 5)
		EqualMsg("7 and 2", LowestCommonAncestor(root, 7, 2), 2)
		EqualMsg("3 and 8", LowestCommonAncestor(root, 3, 8), 3)
		EqualMsg("4 and 4", LowestCommonAncestor(root, 4, 4), 4)
	})
	Test("isValidBst accepts a BST", func() {
		Equal(IsValidBST(tree(8, 3, 10, 1, 6, null, 14, null, null, 4, 7, 13)), true)
		Equal(IsValidBST(tree(2, 1, 3)), true)
	})
	Test("isValidBst rejects a child on the wrong side", func() {
		EqualMsg("[2, 3, 1]", IsValidBST(tree(2, 3, 1)), false)
		EqualMsg("the example tree", IsValidBST(tree(example...)), false)
	})
	Test("isValidBst checks every ancestor, not just the parent", func() {
		EqualMsg("3 is in the right subtree of 5", IsValidBST(tree(5, 1, 6, null, null, 3, 7)), false)
		EqualMsg("12 is in the left subtree of 10", IsValidBST(tree(10, 5, 15, 1, 12)), false)
	})
	Test("isValidBst with the 32-bit extremes", func() {
		const lo, hi = math.MinInt32, math.MaxInt32
		EqualMsg("[MAX]", IsValidBST(tree(hi)), true)
		EqualMsg("[MAX, MIN]", IsValidBST(tree(hi, lo)), true)
		EqualMsg("[MIN, null, MAX]", IsValidBST(tree(lo, null, hi)), true)
		EqualMsg("[0, MIN, MAX]", IsValidBST(tree(0, lo, hi)), true)
		EqualMsg("[MIN, MAX]", IsValidBST(tree(lo, hi)), false)
		EqualMsg("[MAX, null, MIN]", IsValidBST(tree(hi, null, lo)), false)
	})
	Test("negative values", func() {
		root := tree(-10, -20, 5, null, -15)
		EqualMsg("MaxDepth", MaxDepth(root), 3)
		EqualMsg("LevelOrder", LevelOrder(root), [][]int{{-10}, {-20, 5}, {-15}})
		EqualMsg("Diameter", Diameter(root), 3)
		EqualMsg("LowestCommonAncestor(-15, 5)", LowestCommonAncestor(root, -15, 5), -10)
		EqualMsg("LowestCommonAncestor(-15, -20)", LowestCommonAncestor(root, -15, -20), -20)
		EqualMsg("IsValidBST", IsValidBST(root), true)
	})
	Test("a chain of 3,000 nodes", func() {
		// 3000 at the top, each node the left child of the one above, 1 at the bottom.
		levels := []int{3000}
		for v := 2999; v >= 1; v-- {
			levels = append(levels, v, null)
		}
		root := tree(levels...)
		EqualMsg("MaxDepth", MaxDepth(root), 3000)
		order := LevelOrder(root)
		EqualMsg("number of levels", len(order), 3000)
		EqualMsg("first and last level", [][]int{order[0], order[2999]}, [][]int{{3000}, {1}})
		EqualMsg("Diameter", Diameter(root), 2999)
		EqualMsg("LowestCommonAncestor(1, 2)", LowestCommonAncestor(root, 1, 2), 2)
		EqualMsg("LowestCommonAncestor(1, 3000)", LowestCommonAncestor(root, 1, 3000), 3000)
		EqualMsg("IsValidBST", IsValidBST(root), true)
	})
	Test("a complete tree of 131,071 nodes within 1 second", func() {
		levels := completeLevels(17, 0)
		root := tree(levels...)
		var depth, diameter int
		var order [][]int
		var lca []int
		var valid bool
		Within(1000, "all five functions on 131,071 nodes", func() {
			depth = MaxDepth(root)
			order = LevelOrder(root)
			diameter = Diameter(root)
			lca = []int{LowestCommonAncestor(root, 1, 131071), LowestCommonAncestor(root, 1, 3)}
			valid = IsValidBST(root)
		})
		EqualMsg("MaxDepth", depth, 17)
		sizes := make([]int, len(order))
		for i, level := range order {
			sizes[i] = len(level)
		}
		want := make([]int, 17)
		for d := range want {
			want[d] = 1 << d
		}
		EqualMsg("level sizes", sizes, want)
		EqualMsg("LevelOrder values", flatten(order), levels)
		EqualMsg("Diameter", diameter, 32)
		EqualMsg("LowestCommonAncestor(1, 131071) and (1, 3)", lca, []int{65536, 2})
		EqualMsg("IsValidBST", valid, true)
	})
	Test("a 3,000-node chain above a complete tree within 500 ms", func() {
		// 1 at the top, each node the right child of the one above, down to 3000.
		// Under 3000 hangs a complete BST of 262,143 nodes holding 3001 .. 265143.
		levels := []int{1}
		for v := 2; v <= 3000; v++ {
			levels = append(levels, null, v)
		}
		levels = append(levels, null)
		levels = append(levels, completeLevels(18, 3000)...)
		root := tree(levels...)
		var diameter int
		var valid bool
		Within(500, "Diameter and IsValidBST on 265,143 nodes", func() {
			diameter = Diameter(root)
			valid = IsValidBST(root)
		})
		EqualMsg("Diameter", diameter, 3017)
		EqualMsg("IsValidBST", valid, true)
		EqualMsg("MaxDepth", MaxDepth(root), 3018)
		order := LevelOrder(root)
		EqualMsg("number of levels", len(order), 3018)
		EqualMsg("LevelOrder values", flatten(order), without(levels, null))
		EqualMsg("LowestCommonAncestor(3001, 265143)", LowestCommonAncestor(root, 3001, 265143), 134072)
		EqualMsg("LowestCommonAncestor(2999, 265143)", LowestCommonAncestor(root, 2999, 265143), 2999)
	})
	RunTests()
}
