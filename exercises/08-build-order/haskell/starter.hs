module Solution (buildOrder) where

-- | An order that runs every task once, where a dependency (a, b) means a
-- runs before b. When several tasks are ready, the alphabetically smallest
-- runs first. Left lists every task that can't be scheduled, sorted.
buildOrder :: [String] -> [(String, String)] -> Either [String] [String]
buildOrder = error "TODO: implement buildOrder"
