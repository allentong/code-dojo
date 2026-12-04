module Solution (daysUntilHigher, rollingMax, largestRectangle) where

-- | For each day, the number of days until a strictly higher price, or 0 if
-- no later day is higher.
daysUntilHigher :: [Int] -> [Int]
daysUntilHigher = error "TODO: implement daysUntilHigher"

-- | The largest value in every window of k consecutive values, left to right.
-- 1 <= k <= length values, so the result has length values - k + 1 entries.
rollingMax :: [Int] -> Int -> [Int]
rollingMax = error "TODO: implement rollingMax"

-- | The area of the largest rectangle under a bar chart of non-negative
-- heights, where every bar is 1 wide. No bars gives 0.
largestRectangle :: [Int] -> Int
largestRectangle = error "TODO: implement largestRectangle"
