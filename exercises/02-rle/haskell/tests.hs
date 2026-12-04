module Main (main) where

import Control.Exception (evaluate)
import Data.Char (chr, ord)
import Dojo
import Solution

main :: IO ()
main =
  runTests
    [ test "empty string encodes to empty" $ eq (encode "") ""
    , test "single character" $ eq (encode "a") "1a"
    , test "runs of different lengths" $ eq (encode "aaabccdddd") "3a1b2c4d"
    , test "no repeats" $ eq (encode "abcabc") "1a1b1c1a1b1c"
    , test "spaces and punctuation are ordinary characters" $ eq (encode "  hi!!") "2 1h1i2!"
    , test "counts can have several digits" $ eq (encode (replicate 12 'a' ++ "b")) "12a1b"
    , test "empty string decodes to empty" $ eq (decode "") ""
    , test "decode expands each run" $ eq (decode "3a1b2c4d") "aaabccdddd"
    , test "decode reads multi-digit counts" $ do
        eq (decode "10x2y") (replicate 10 'x' ++ "yy")
        eq (decode "100z") (replicate 100 'z')
    , test "decode keeps spaces and punctuation" $ eq (decode "2 1h1i2!") "  hi!!"
    , test "decode undoes encode" $
        mapM_
          (\s -> eqMsg (show s) (decode (encode s)) s)
          ["hello  world", replicate 30 'z', "a.b..c...", "x"]
    , test "200,000 characters round trip" $ do
        _ <- evaluate (length long + length longEncoded)
        within 2000 "encoding and decoding 200,000 characters" $ do
          eq (encode long) longEncoded
          eq (decode (encode long)) long
    ]

-- | Runs of length 1 to 9 over cycling letters, cut off at 200,000
-- characters. Neighbouring runs always use different letters.
longRuns :: [(Int, Char)]
longRuns = cut 200000 [(i `mod` 9 + 1, chr (ord 'a' + i `mod` 26)) | i <- [0 ..]]
  where
    cut budget ((n, c) : rest) | budget > 0 = (min n budget, c) : cut (budget - n) rest
    cut _ _ = []

long :: String
long = concatMap (\(n, c) -> replicate n c) longRuns

longEncoded :: String
longEncoded = concatMap (\(n, c) -> show n ++ [c]) longRuns
