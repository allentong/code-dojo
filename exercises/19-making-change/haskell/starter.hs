module Solution (fewestCoins, waysToPay, bestSchedule) where

-- | The fewest coins that add up to exactly the amount, or -1 if no
-- combination works. Each denomination can be used any number of times.
fewestCoins :: [Int] -> Int -> Int
fewestCoins = error "TODO: implement fewestCoins"

-- | How many combinations of coins add up to exactly the amount. Order
-- doesn't matter, so 1 + 2 and 2 + 1 count once.
waysToPay :: [Int] -> Int -> Int
waysToPay = error "TODO: implement waysToPay"

-- | The largest total payout from slots where no two picked slots are
-- adjacent.
bestSchedule :: [Int] -> Int
bestSchedule = error "TODO: implement bestSchedule"
