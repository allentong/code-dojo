module Solution (bundles, orderings, splitPhrase) where

-- | Every combination of prices (each usable any number of times) that costs
-- exactly the budget. Each bundle is ascending; the list is in lexicographic
-- order. Prices are distinct and positive. Arguments: prices, budget.
bundles :: [Int] -> Int -> [[Int]]
bundles = error "TODO: implement bundles"

-- | Every ordering of the distinct items, in lexicographic order.
orderings :: [String] -> [[String]]
orderings = error "TODO: implement orderings"

-- | Every way to split the text into dictionary words (each usable any number
-- of times), as the words joined by single spaces, sorted.
-- Arguments: text, dictionary.
splitPhrase :: String -> [String] -> [String]
splitPhrase = error "TODO: implement splitPhrase"
