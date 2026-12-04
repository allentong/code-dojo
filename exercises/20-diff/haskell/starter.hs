module Solution (editDistance, diffLines) where

-- | The Levenshtein distance between two strings: the fewest single-character
-- inserts, deletes and substitutions that turn the first into the second.
editDistance :: String -> String -> Int
editDistance = error "TODO: implement editDistance"

-- | A line diff of two files. Each output line is "  " (kept), "- " (only in
-- the first) or "+ " (only in the second) followed by the line. The README
-- gives the exact walk.
diffLines :: [String] -> [String] -> [String]
diffLines = error "TODO: implement diffLines"
