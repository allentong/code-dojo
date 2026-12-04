module Main (main) where

import Dojo
import Solution

main :: IO ()
main =
  runTests
    [ test "empty string is balanced" $ eq (isBalanced "") True
    , test "single pair" $ eq (isBalanced "()") True
    , test "all three kinds, nested" $ eq (isBalanced "{[()()]}") True
    , test "interleaved pairs are not balanced" $ eq (isBalanced "([)]") False
    , test "unclosed openers" $ eq (isBalanced "(((") False
    , test "closer before opener" $ eq (isBalanced ")(") False
    , test "lone closer" $ eq (isBalanced "}") False
    , test "wrong closer" $ eq (isBalanced "(]") False
    , test "other characters are ignored" $ do
        eq (isBalanced "a(b[c]d)e") True
        eq (isBalanced "fn main() { let v = vec![1, 2]; }") True
        eq (isBalanced "if (a[0] > b) {") False
    , test "deep nesting (100,000 levels)" $ do
        let n = 100000
        eq (isBalanced (replicate n '(' ++ replicate n ')')) True
        eq (isBalanced (replicate (n + 1) '(' ++ replicate n ')')) False
    ]
