package main

// Node is a binary tree node. A nil *Node is the empty tree.
type Node struct {
	Val         int
	Left, Right *Node
}

// MaxDepth returns the number of nodes on the longest root-to-leaf path. The
// empty tree has depth 0.
func MaxDepth(root *Node) int {
	panic("TODO: implement MaxDepth")
}

// LevelOrder returns the values level by level, each level left to right.
func LevelOrder(root *Node) [][]int {
	panic("TODO: implement LevelOrder")
}

// Diameter returns the number of edges on the longest path between two nodes.
func Diameter(root *Node) int {
	panic("TODO: implement Diameter")
}

// LowestCommonAncestor returns the value of the deepest node with both p and q
// in its subtree. Both are in the tree.
func LowestCommonAncestor(root *Node, p, q int) int {
	panic("TODO: implement LowestCommonAncestor")
}

// IsValidBST reports whether every left subtree holds smaller values and every
// right subtree larger ones.
func IsValidBST(root *Node) bool {
	panic("TODO: implement IsValidBST")
}
