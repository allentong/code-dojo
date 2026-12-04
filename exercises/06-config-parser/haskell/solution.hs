module Solution (ConfigError (..), parseConfig, renderError) where

import Control.Monad (foldM)
import Data.Char (isSpace)
import Data.List (dropWhileEnd)
import qualified Data.Map.Strict as Map

data ConfigError
  = MissingEquals Int
  | EmptyKey Int
  | DuplicateKey Int String
  deriving (Eq, Show)

-- | foldM in Either stops at the first Left, so the first error wins.
parseConfig :: String -> Either ConfigError (Map.Map String String)
parseConfig = foldM addLine Map.empty . zip [1 ..] . lines
  where
    addLine config (n, raw) = case trim raw of
      "" -> Right config
      '#' : _ -> Right config
      line -> case break (== '=') line of
        (_, "") -> Left (MissingEquals n)
        (rawKey, _ : rawValue)
          | null key -> Left (EmptyKey n)
          | key `Map.member` config -> Left (DuplicateKey n key)
          | otherwise -> Right (Map.insert key (trim rawValue) config)
          where
            key = trim rawKey

renderError :: ConfigError -> String
renderError err = case err of
  MissingEquals n -> at n "missing '='"
  EmptyKey n -> at n "empty key"
  DuplicateKey n key -> at n ("duplicate key '" ++ key ++ "'")
  where
    at n message = "line " ++ show n ++ ": " ++ message

trim :: String -> String
trim = dropWhileEnd isSpace . dropWhile isSpace
