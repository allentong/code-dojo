module Main (main) where

import Control.Exception (evaluate)
import Data.List (foldl')
import Dojo
import Solution

-- | Expects a successful split and returns the shares.
sharesOf :: Int -> [Int] -> IO [Int]
sharesOf total weights = case split total weights of
  Right shares -> pure shares
  Left err -> do
    check False ("split " ++ show total ++ " " ++ show weights ++ " returned Left " ++ show err)
    pure []

main :: IO ()
main =
  runTests
    [ test "equal weights split evenly" $ do
        eq (split 1000 [1, 1]) (Right [500, 500])
        eq (split 10000 [1, 1, 1, 1]) (Right [2500, 2500, 2500, 2500])
    , test "a single weight takes the whole total" $ eq (split 999 [5]) (Right [999])
    , test "zero weights get nothing" $ do
        eq (split 1000 [0, 3, 1]) (Right [0, 750, 250])
        eq (split 10 [0, 1, 1, 0]) (Right [0, 5, 5, 0])
    , test "a zero total gives zero shares" $ eq (split 0 [1, 2, 3]) (Right [0, 0, 0])
    , test "no positive weight is an error" $ do
        eq (split 100 [0, 0]) (Left NoWeight)
        eq (split 100 []) (Left NoWeight)
    , test "shares always add up to the total" $
        mapM_
          ( \(total, weights) -> do
              shares <- sharesOf total weights
              eqMsg ("sum of split " ++ show total ++ " " ++ show weights) (sum shares) total
          )
          [(7, [1, 1, 1]), (-7, [1, 1, 1]), (100, [1, 2]), (-999, [3, 5, 7]), (123457, [2, 3, 5, 7, 11])]
    , test "fewer cents than people" $ do
        eq (split 3 [1, 1, 1, 1, 1]) (Right [1, 1, 1, 0, 0])
        eq (split 100 [1, 1, 1]) (Right [34, 33, 33])
    , test "the leftover cent goes to the largest remainder" $ eq (split 100 [1, 2]) (Right [33, 67])
    , test "leftover cents go to the largest remainders first" $ eq (split 10 [1, 2, 4]) (Right [1, 3, 6])
    , test "equal remainders go to the lower index" $ do
        eq (split 10 [2, 1, 1]) (Right [5, 3, 2])
        eq (split 13 [2, 1, 1, 1]) (Right [5, 3, 3, 2])
    , test "percentages of a dollar split exactly" $ do
        eq (split 100 [71, 29]) (Right [71, 29])
        eq (split 100 [17, 29, 54]) (Right [17, 29, 54])
    , test "large totals split exactly" $
        eq (split 10000000000 [31, 69]) (Right [3100000000, 6900000000])
    , test "a negative total splits like a refund" $ do
        eq (split (-100) [1, 1, 1]) (Right [-34, -33, -33])
        eq (split (-100) [1, 2]) (Right [-33, -67])
    , test "a negative total mirrors the positive split" $ do
        eq (split (-13) [2, 1, 1, 1]) (Right [-5, -3, -3, -2])
        eq (split (-101) [1, 1]) (Right [-51, -50])
        eq (split (-10) [1, 2, 4]) (Right [-1, -3, -6])
    , test "formatCents groups thousands with commas" $ do
        eq (formatCents 1234567) "$12,345.67"
        eq (formatCents 99999) "$999.99"
        eq (formatCents 100000099) "$1,000,000.99"
        eq (formatCents 123456789012) "$1,234,567,890.12"
    , test "formatCents always shows two cent digits" $ do
        eq (formatCents 5) "$0.05"
        eq (formatCents 0) "$0.00"
        eq (formatCents 1205) "$12.05"
        eq (formatCents 100000) "$1,000.00"
    , test "formatCents puts the minus sign before the dollar sign" $ do
        eq (formatCents (-5)) "-$0.05"
        eq (formatCents (-100000)) "-$1,000.00"
        eq (formatCents (-1234567)) "-$12,345.67"
    , test "200,000 weights within 1 second" $ do
        let weights = [i * 7919 `mod` 1000 | i <- [0 .. 199999]]
        _ <- evaluate (sum weights)
        shares <- within 1000 "split among 200,000 weights" $ do
          shares <- sharesOf 1234567891 weights
          _ <- evaluate (sum shares)
          pure shares
        eqMsg "sum of shares" (sum shares) 1234567891
        let checksum = foldl' (\acc (i, share) -> (acc + share * i) `mod` 1000000007) 0 (zip [1 ..] shares)
        eqMsg "shares[1], shares[199999] and checksum" [shares !! 1, last shares, checksum] [11357, 1001, 321315332]
    ]
