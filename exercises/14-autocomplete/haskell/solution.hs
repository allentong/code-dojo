module Solution (Autocomplete, empty, add, remove, countPrefix, complete) where

import Data.List (sortOn)
import Data.Map.Strict (Map)
import qualified Data.Map.Strict as Map
import Data.Maybe (isJust)
import Data.Ord (Down (..))

-- | A trie node. score is Just for a stored word. count is how many stored
-- words pass through or end at this node.
data Autocomplete = Node
  { score :: !(Maybe Int)
  , count :: !Int
  , children :: !(Map Char Autocomplete)
  }

empty :: Autocomplete
empty = Node Nothing 0 Map.empty

-- | The node for a prefix, if some stored word starts with it.
find :: String -> Autocomplete -> Maybe Autocomplete
find [] node = Just node
find (c : cs) node = Map.lookup c (children node) >>= find cs

member :: String -> Autocomplete -> Bool
member word = maybe False (isJust . score) . find word

add :: String -> Int -> Autocomplete -> Autocomplete
add word s trie = go word trie
  where
    bump = if member word trie then 0 else 1
    go [] node = node {score = Just s, count = count node + bump}
    go (c : cs) node =
      let child = Map.findWithDefault empty c (children node)
       in node {count = count node + bump, children = Map.insert c (go cs child) (children node)}

remove :: String -> Autocomplete -> (Bool, Autocomplete)
remove word trie
  | member word trie = (True, go word trie)
  | otherwise = (False, trie)
  where
    go [] node = node {score = Nothing, count = count node - 1}
    go (c : cs) node = node {count = count node - 1, children = Map.update (prune . go cs) c (children node)}
    -- A branch that no word uses any more is dropped.
    prune child = if count child == 0 then Nothing else Just child

countPrefix :: String -> Autocomplete -> Int
countPrefix prefix = maybe 0 count . find prefix

complete :: String -> Int -> Autocomplete -> [String]
complete prefix k trie = case find prefix trie of
  Nothing -> []
  Just node -> map fst . take k . sortOn (\(w, s) -> (Down s, w)) $ collect (reverse prefix) node
  where
    -- rev is the path so far, reversed, so each step down is a cons.
    collect rev node =
      [(reverse rev, s) | Just s <- [score node]]
        ++ concat [collect (c : rev) child | (c, child) <- Map.toList (children node)]
