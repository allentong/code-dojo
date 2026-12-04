module Solution (isBalanced) where

isBalanced :: String -> Bool
isBalanced = go []
  where
    go stack [] = null stack
    go stack (c : cs)
      | c `elem` "([{" = go (c : stack) cs
      | Just opener <- lookup c pairs = case stack of
          top : rest | top == opener -> go rest cs
          _ -> False
      | otherwise = go stack cs
    pairs = [(')', '('), (']', '['), ('}', '{')]
