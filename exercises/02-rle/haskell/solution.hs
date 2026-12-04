module Solution (encode, decode) where

import Data.Char (isDigit)
import qualified Data.List.NonEmpty as NE

encode :: String -> String
encode = concatMap encodeRun . NE.group
  where
    encodeRun run = show (length run) ++ [NE.head run]

decode :: String -> String
decode s = case span isDigit s of
  (count@(_ : _), c : rest) -> replicate (read count) c ++ decode rest
  _ -> ""
