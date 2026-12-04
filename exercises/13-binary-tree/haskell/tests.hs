module Main (main) where

import Control.Exception (evaluate)
import Data.Array (listArray, (!))
import Data.List (scanl')
import Data.Maybe (catMaybes, isJust)
import Dojo
import Solution

-- | Builds a tree from level order, where Nothing marks a missing child. The
-- k-th Just entry (counting from 0) has its children at indexes 2k + 1 and 2k + 2.
fromLevels :: [Maybe Int] -> Tree
fromLevels entries = build 0
  where
    n = length entries
    values = listArray (0, n - 1) entries
    -- rank ! i is the number of Just entries before index i.
    rank = listArray (0, n - 1) (scanl' (\k e -> if isJust e then k + 1 else k) 0 entries)
    build :: Int -> Tree
    build i
      | i >= n = Leaf
      | otherwise = case values ! i of
          Nothing -> Leaf
          Just v -> let k = rank ! i in Node (build (2 * k + 1)) v (build (2 * k + 2))

-- | tree "3, 9, 20, null, null, 15, 7"
tree :: String -> Tree
tree = fromLevels . map entry . words . map (\c -> if c == ',' then ' ' else c)
  where
    entry "null" = Nothing
    entry s = Just (read s)

-- | Level order of a complete BST of the given height holding
-- offset + 1 .. offset + 2^height - 1.
completeLevels :: Int -> Int -> [Int]
completeLevels height offset =
  [offset + (2 * i + 1) * 2 ^ (height - 1 - d) | d <- [0 .. height - 1], i <- [0 .. 2 ^ d - 1]]

-- | Counts the nodes, which also builds the whole tree before a timed test.
size :: Tree -> Int
size Leaf = 0
size (Node l _ r) = size l + 1 + size r

example :: Tree
example = tree "3, 9, 20, null, null, 15, 7"

lcaTree :: Tree
lcaTree = tree "3, 5, 1, 6, 2, 0, 8, null, null, 7, 4"

minI, maxI :: Int
minI = -2147483648
maxI = 2147483647

main :: IO ()
main =
  runTests
    [ test "empty tree" $ do
        eqMsg "maxDepth" (maxDepth Leaf) 0
        eqMsg "levelOrder" (levelOrder Leaf) []
        eqMsg "diameter" (diameter Leaf) 0
        eqMsg "isValidBst" (isValidBst (tree "")) True
    , test "single node" $ do
        let root = tree "7"
        eqMsg "maxDepth" (maxDepth root) 1
        eqMsg "levelOrder" (levelOrder root) [[7]]
        eqMsg "diameter" (diameter root) 0
        eqMsg "lowestCommonAncestor" (lowestCommonAncestor root 7 7) 7
        eqMsg "isValidBst" (isValidBst root) True
    , test "maxDepth of the example tree" $ do
        eq (maxDepth example) 3
        eq (maxDepth (tree "1, null, 2")) 2
    , test "levelOrder of the example tree" $
        eq (levelOrder example) [[3], [9, 20], [15, 7]]
    , test "levelOrder skips missing children" $
        eq (levelOrder (tree "1, 2, 3, 4, null, null, 5, 6")) [[1], [2, 3], [4, 5], [6]]
    , test "diameter through the root" $ do
        eq (diameter example) 3
        eq (diameter (tree "1, 2, 3, 4, 5")) 3
        eq (diameter (tree "1, 2")) 1
    , test "diameter that skips the root" $
        -- The longest path is 7, 5, 3, 2, 4, 6, 8. The root 1 is not on it.
        eq (diameter (tree "1, 2, null, 3, 4, 5, null, null, 6, 7, null, null, 8")) 6
    , test "lowestCommonAncestor of two nodes" $ do
        eqMsg "5 and 1" (lowestCommonAncestor lcaTree 5 1) 3
        eqMsg "7 and 4" (lowestCommonAncestor lcaTree 7 4) 2
        eqMsg "6 and 4" (lowestCommonAncestor lcaTree 6 4) 5
        eqMsg "7 and 8" (lowestCommonAncestor lcaTree 7 8) 3
        eqMsg "0 and 8" (lowestCommonAncestor lcaTree 0 8) 1
        eqMsg "15 and 7 in the example tree" (lowestCommonAncestor example 15 7) 20
    , test "a node is its own ancestor" $ do
        eqMsg "5 and 4" (lowestCommonAncestor lcaTree 5 4) 5
        eqMsg "7 and 2" (lowestCommonAncestor lcaTree 7 2) 2
        eqMsg "3 and 8" (lowestCommonAncestor lcaTree 3 8) 3
        eqMsg "4 and 4" (lowestCommonAncestor lcaTree 4 4) 4
    , test "isValidBst accepts a BST" $ do
        eq (isValidBst (tree "8, 3, 10, 1, 6, null, 14, null, null, 4, 7, 13")) True
        eq (isValidBst (tree "2, 1, 3")) True
    , test "isValidBst rejects a child on the wrong side" $ do
        eqMsg "[2, 3, 1]" (isValidBst (tree "2, 3, 1")) False
        eqMsg "the example tree" (isValidBst example) False
    , test "isValidBst checks every ancestor, not just the parent" $ do
        eqMsg "3 is in the right subtree of 5" (isValidBst (tree "5, 1, 6, null, null, 3, 7")) False
        eqMsg "12 is in the left subtree of 10" (isValidBst (tree "10, 5, 15, 1, 12")) False
    , test "isValidBst with the 32-bit extremes" $ do
        let valid = isValidBst . fromLevels
        eqMsg "[MAX]" (valid [Just maxI]) True
        eqMsg "[MAX, MIN]" (valid [Just maxI, Just minI]) True
        eqMsg "[MIN, null, MAX]" (valid [Just minI, Nothing, Just maxI]) True
        eqMsg "[0, MIN, MAX]" (valid [Just 0, Just minI, Just maxI]) True
        eqMsg "[MIN, MAX]" (valid [Just minI, Just maxI]) False
        eqMsg "[MAX, null, MIN]" (valid [Just maxI, Nothing, Just minI]) False
    , test "negative values" $ do
        let root = tree "-10, -20, 5, null, -15"
        eqMsg "maxDepth" (maxDepth root) 3
        eqMsg "levelOrder" (levelOrder root) [[-10], [-20, 5], [-15]]
        eqMsg "diameter" (diameter root) 3
        eqMsg "lowestCommonAncestor -15 5" (lowestCommonAncestor root (-15) 5) (-10)
        eqMsg "lowestCommonAncestor -15 -20" (lowestCommonAncestor root (-15) (-20)) (-20)
        eqMsg "isValidBst" (isValidBst root) True
    , test "a chain of 3,000 nodes" $ do
        -- 3000 at the top, each node the left child of the one above, 1 at the bottom.
        let root = fromLevels (Just 3000 : concat [[Just v, Nothing] | v <- [2999, 2998 .. 1]])
            order = levelOrder root
        eqMsg "maxDepth" (maxDepth root) 3000
        eqMsg "number of levels" (length order) 3000
        eqMsg "first and last level" (head order, last order) ([3000], [1])
        eqMsg "diameter" (diameter root) 2999
        eqMsg "lowestCommonAncestor 1 2" (lowestCommonAncestor root 1 2) 2
        eqMsg "lowestCommonAncestor 1 3000" (lowestCommonAncestor root 1 3000) 3000
        eqMsg "isValidBst" (isValidBst root) True
    , test "a complete tree of 131,071 nodes within 1 second" $ do
        let values = completeLevels 17 0
            root = fromLevels (map Just values)
        _ <- evaluate (size root)
        within 1000 "all five functions on 131,071 nodes" $ do
          let order = levelOrder root
          eqMsg "maxDepth" (maxDepth root) 17
          eqMsg "level sizes" (map length order) [2 ^ d | d <- [0 .. 16 :: Int]]
          eqMsg "levelOrder values" (concat order) values
          eqMsg "diameter" (diameter root) 32
          eqMsg "lowestCommonAncestor 1 131071" (lowestCommonAncestor root 1 131071) 65536
          eqMsg "lowestCommonAncestor 1 3" (lowestCommonAncestor root 1 3) 2
          eqMsg "isValidBst" (isValidBst root) True
    , test "a 3,000-node chain above a complete tree within 500 ms" $ do
        -- 1 at the top, each node the right child of the one above, down to 3000.
        -- Under 3000 hangs a complete BST of 262,143 nodes holding 3001 .. 265143.
        let levels =
              Just 1 : concat [[Nothing, Just v] | v <- [2 .. 3000]]
                ++ Nothing : map Just (completeLevels 18 3000)
            root = fromLevels levels
        _ <- evaluate (size root)
        within 500 "diameter and isValidBst on 265,143 nodes" $ do
          eqMsg "diameter" (diameter root) 3017
          eqMsg "isValidBst" (isValidBst root) True
        let order = levelOrder root
        eqMsg "maxDepth" (maxDepth root) 3018
        eqMsg "number of levels" (length order) 3018
        eqMsg "levelOrder values" (concat order) (catMaybes levels)
        eqMsg "lowestCommonAncestor 3001 265143" (lowestCommonAncestor root 3001 265143) 134072
        eqMsg "lowestCommonAncestor 2999 265143" (lowestCommonAncestor root 2999 265143) 2999
    ]
