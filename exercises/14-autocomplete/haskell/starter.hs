module Solution (Autocomplete, empty, add, remove, countPrefix, complete) where

-- | Scored words that can suggest the best completions for a prefix.
data Autocomplete = Autocomplete -- TODO: replace with your representation

-- | An autocomplete with no words.
empty :: Autocomplete
empty = error "TODO: implement empty"

-- | Stores a word (lowercase a to z, non-empty) with a score. Adding a stored
-- word replaces its score.
add :: String -> Int -> Autocomplete -> Autocomplete
add = error "TODO: implement add"

-- | Deletes a word. The Bool is False, and the autocomplete unchanged, if the
-- word isn't stored.
remove :: String -> Autocomplete -> (Bool, Autocomplete)
remove = error "TODO: implement remove"

-- | How many stored words start with the prefix. The empty prefix counts
-- every word.
countPrefix :: String -> Autocomplete -> Int
countPrefix = error "TODO: implement countPrefix"

-- | Up to k stored words starting with the prefix: highest score first, ties
-- alphabetical.
complete :: String -> Int -> Autocomplete -> [String]
complete = error "TODO: implement complete"
