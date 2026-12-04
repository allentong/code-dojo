module Solution (buildOrder) where

import Data.List (foldl')
import qualified Data.Map.Strict as Map
import qualified Data.Set as Set

buildOrder :: [String] -> [(String, String)] -> Either [String] [String]
buildOrder tasks deps = go (Map.keysSet (Map.filter (== 0) unmet0)) unmet0 []
  where
    edges = Set.toList (Set.fromList deps) -- a repeated dependency counts once
    dependents = Map.fromListWith (++) [(a, [b]) | (a, b) <- edges]
    -- For every task that hasn't run: how many of its prerequisites haven't run.
    unmet0 :: Map.Map String Int
    unmet0 = Map.fromListWith (+) ([(t, 0) | t <- tasks] ++ [(b, 1) | (_, b) <- edges])

    -- `ready` holds the tasks in `unmet` whose count is 0.
    go ready unmet order = case Set.minView ready of
      Nothing
        | Map.null unmet -> Right (reverse order)
        | otherwise -> Left (Map.keys unmet) -- on a cycle or stuck behind one
      Just (task, rest) ->
        let next = Map.findWithDefault [] task dependents
            unmet' = foldl' (\m b -> Map.adjust (subtract 1) b m) (Map.delete task unmet) next
            unlocked = Set.fromList [b | b <- next, Map.lookup b unmet' == Just 0]
         in go (Set.union rest unlocked) unmet' (task : order)
