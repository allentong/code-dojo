package main

// Node is a binary tree node. A nil *Node is the empty tree.
type Node struct {
	Val         int
	Left, Right *Node
}

// MaxDepth returns the number of nodes on the longest root-to-leaf path.
func MaxDepth(root *Node) int {
	if root == nil {
		return 0
	}
	return 1 + max(MaxDepth(root.Left), MaxDepth(root.Right))
}

// LevelOrder returns the values level by level, each level left to right.
func LevelOrder(root *Node) [][]int {
	var levels [][]int
	var level []*Node
	if root != nil {
		level = []*Node{root}
	}
	for len(level) > 0 {
		values := make([]int, 0, len(level))
		var next []*Node
		for _, n := range level {
			values = append(values, n.Val)
			if n.Left != nil {
				next = append(next, n.Left)
			}
			if n.Right != nil {
				next = append(next, n.Right)
			}
		}
		levels = append(levels, values)
		level = next
	}
	return levels
}

// Diameter returns the number of edges on the longest path between two nodes.
func Diameter(root *Node) int {
	best := 0
	// height returns the subtree's height in nodes. The longest path through n
	// has left height + right height edges.
	var height func(n *Node) int
	height = func(n *Node) int {
		if n == nil {
			return 0
		}
		left, right := height(n.Left), height(n.Right)
		best = max(best, left+right)
		return 1 + max(left, right)
	}
	height(root)
	return best
}

// LowestCommonAncestor returns the value of the deepest node with both p and q
// in its subtree.
func LowestCommonAncestor(root *Node, p, q int) int {
	n := findAncestor(root, p, q)
	if n == nil {
		panic("p and q must both be in the tree")
	}
	return n.Val
}

// findAncestor returns the ancestor if both p and q are under n, otherwise
// whichever of them it found, otherwise nil.
func findAncestor(n *Node, p, q int) *Node {
	if n == nil || n.Val == p || n.Val == q {
		return n
	}
	left, right := findAncestor(n.Left, p, q), findAncestor(n.Right, p, q)
	switch {
	case left != nil && right != nil:
		return n
	case left != nil:
		return left
	default:
		return right
	}
}

// IsValidBST reports whether every left subtree holds smaller values and every
// right subtree larger ones.
func IsValidBST(root *Node) bool {
	return inRange(root, nil, nil)
}

// inRange reports whether every value under n is strictly between low and
// high. A nil bound means that side is open.
func inRange(n *Node, low, high *int) bool {
	if n == nil {
		return true
	}
	if (low != nil && n.Val <= *low) || (high != nil && n.Val >= *high) {
		return false
	}
	return inRange(n.Left, low, &n.Val) && inRange(n.Right, &n.Val, high)
}
