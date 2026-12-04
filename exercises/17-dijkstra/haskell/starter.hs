module Solution (Road, cheapestFrom, cheapestPath) where

-- | A one-way road: (from, to, cost). Costs are never negative.
type Road = (Int, Int, Int)

-- | The cheapest total cost from the start to every node 0 .. n-1: 0 for the
-- start, -1 for nodes no route reaches. Arguments: n, roads, start.
cheapestFrom :: Int -> [Road] -> Int -> [Int]
cheapestFrom = error "TODO: implement cheapestFrom"

-- | One cheapest route from the start to the goal as the nodes it visits
-- (Just [start] when they are equal), or Nothing when no route reaches the
-- goal. Arguments: n, roads, start, goal.
cheapestPath :: Int -> [Road] -> Int -> Int -> Maybe [Int]
cheapestPath = error "TODO: implement cheapestPath"
