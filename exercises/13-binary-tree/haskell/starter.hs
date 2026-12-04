module Solution (Tree (..), maxDepth, levelOrder, diameter, lowestCommonAncestor, isValidBst) where

-- | A binary tree. Leaf is the empty tree.
data Tree = Leaf | Node Tree Int Tree
  deriving (Show, Eq)

-- | Number of nodes on the longest root-to-leaf path. Leaf has depth 0.
maxDepth :: Tree -> Int
maxDepth = error "TODO: implement maxDepth"

-- | The values level by level, each level left to right.
levelOrder :: Tree -> [[Int]]
levelOrder = error "TODO: implement levelOrder"

-- | Number of edges on the longest path between any two nodes.
diameter :: Tree -> Int
diameter = error "TODO: implement diameter"

-- | Value of the deepest node with both p and q in its subtree. Both are in the tree.
lowestCommonAncestor :: Tree -> Int -> Int -> Int
lowestCommonAncestor = error "TODO: implement lowestCommonAncestor"

-- | True when every left subtree holds smaller values and every right subtree larger ones.
isValidBst :: Tree -> Bool
isValidBst = error "TODO: implement isValidBst"
