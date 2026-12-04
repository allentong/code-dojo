module Solution (Flows, flows, net, countPeriodsWithNet, longestBreakEven) where

-- | Net amounts over ranges of a ledger of daily amounts in cents.
data Flows = Flows -- TODO: replace with your representation

-- | Builds the ledger once, in O(n).
flows :: [Int] -> Flows
flows = error "TODO: implement flows"

-- | net f from to is the sum of the amounts from day `from` (included) to day
-- `to` (excluded). 0 <= from <= to <= length amounts. O(1) per call.
net :: Flows -> Int -> Int -> Int
net = error "TODO: implement net"

-- | How many non-empty runs of consecutive days sum to exactly k.
countPeriodsWithNet :: [Int] -> Int -> Int
countPeriodsWithNet = error "TODO: implement countPeriodsWithNet"

-- | The length of the longest run of consecutive days that sums to 0, or 0.
longestBreakEven :: [Int] -> Int
longestBreakEven = error "TODO: implement longestBreakEven"
