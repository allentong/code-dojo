module Solution (Tree (..), maxDepth, levelOrder, diameter, lowestCommonAncestor, isValidBst) where

import Control.Applicative ((<|>))
import Data.Maybe (fromMaybe)

-- | A binary tree. Leaf is the empty tree.
data Tree = Leaf | Node Tree Int Tree
  deriving (Show, Eq)

maxDepth :: Tree -> Int
maxDepth Leaf = 0
maxDepth (Node l _ r) = 1 + max (maxDepth l) (maxDepth r)

levelOrder :: Tree -> [[Int]]
levelOrder tree = go [tree]
  where
    -- The pattern in the comprehension skips the Leafs of each level.
    go level = case [(l, v, r) | Node l v r <- level] of
      [] -> []
      nodes -> [v | (_, v, _) <- nodes] : go (concat [[l, r] | (l, _, r) <- nodes])

diameter :: Tree -> Int
diameter = snd . go
  where
    -- (height in nodes, longest path in edges). The longest path through a
    -- node has left height + right height edges.
    go Leaf = (0, 0)
    go (Node l _ r) = (1 + max hl hr, maximum [hl + hr, dl, dr])
      where
        (hl, dl) = go l
        (hr, dr) = go r

lowestCommonAncestor :: Tree -> Int -> Int -> Int
lowestCommonAncestor tree p q = fromMaybe (error "p and q must both be in the tree") (go tree)
  where
    -- The ancestor if both p and q are below, otherwise whichever one was found.
    go Leaf = Nothing
    go (Node l v r)
      | v == p || v == q = Just v
      | otherwise = case (go l, go r) of
          (Just _, Just _) -> Just v
          (left, right) -> left <|> right

isValidBst :: Tree -> Bool
isValidBst = go Nothing Nothing
  where
    -- Every value must be strictly between the bounds. Nothing means no bound.
    go _ _ Leaf = True
    go lo hi (Node l v r) =
      maybe True (< v) lo && maybe True (> v) hi && go lo (Just v) l && go (Just v) hi r
