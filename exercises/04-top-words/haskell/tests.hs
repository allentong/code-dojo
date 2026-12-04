module Main (main) where

import Dojo
import Solution

main :: IO ()
main =
  runTests
    [ test "empty text has no words" $ eq (topWords 3 "") []
    , test "a single word" $ eq (topWords 1 "hello") [("hello", 1)]
    , test "most frequent first" $
        eq (topWords 2 "The cat and the hat. THE END") [("the", 3), ("and", 1)]
    , test "k = 0 returns nothing" $ eq (topWords 0 "a b c a") []
    , test "k larger than the number of distinct words" $
        eq (topWords 10 "b a c b") [("b", 2), ("a", 1), ("c", 1)]
    , test "words are case-insensitive" $ eq (topWords 1 "Go GO go gO") [("go", 4)]
    , test "digits, apostrophes and hyphens separate words" $
        eq (topWords 3 "don't stop-me 2night abc123def") [("abc", 1), ("def", 1), ("don", 1)]
    , test "ties break alphabetically" $
        eq (topWords 3 "pear apple pear apple fig") [("apple", 2), ("pear", 2), ("fig", 1)]
    , test "text with only separators" $ eq (topWords 5 "123 !!! ---") []
    , test "larger text (60,000 words)" $ do
        let text = concat (replicate 10000 "alpha beta beta gamma gamma gamma ")
        eq (topWords 2 text) [("gamma", 30000), ("beta", 20000)]
    ]
