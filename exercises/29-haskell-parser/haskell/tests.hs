module Main (main) where

import Control.Applicative
import Control.Monad (replicateM)
import Data.Char (digitToInt, isDigit, toUpper)
import Dojo
import Solution

-- | Consumes any one character. Built with the constructor so the instance
-- tests don't depend on satisfy.
anyChar :: Parser Char
anyChar = Parser $ \s -> case s of
  c : rest -> Just (c, rest)
  [] -> Nothing

main :: IO ()
main =
  runTests
    [ test "fmap changes the result and keeps the rest" $ do
        eq (runParser (fmap toUpper anyChar) "abc") (Just ('A', "bc"))
        eq (runParser (fmap toUpper anyChar) "") Nothing
    , test "pure consumes nothing; <*> runs parsers in sequence" $ do
        eq (runParser (pure 'x') "abc") (Just ('x', "abc"))
        eq (runParser ((,) <$> anyChar <*> anyChar) "abc") (Just (('a', 'b'), "c"))
        eq (runParser ((,) <$> anyChar <*> anyChar) "a") Nothing
        eq (runParser ((,) <$> (empty :: Parser Char) <*> anyChar) "ab") Nothing
    , test ">>= passes the result to the next parser" $ do
        let counted = anyChar >>= \n -> replicateM (digitToInt n) anyChar
        eq (runParser counted "3abcd") (Just ("abc", "d"))
        eq (runParser counted "0xyz") (Just ("", "xyz"))
        eq (runParser counted "4ab") Nothing
    , test "<|> retries on the original input; empty always fails" $ do
        eq (runParser (empty :: Parser Char) "abc") Nothing
        eq (runParser ((anyChar *> anyChar *> empty) <|> anyChar) "abc") (Just ('a', "bc"))
        eq (runParser (anyChar <|> pure 'z') "") (Just ('z', ""))
        eq (runParser (anyChar <|> pure 'z') "q") (Just ('q', ""))
    , test "satisfy and char with some and many" $ do
        eq (runParser (satisfy isDigit) "1a") (Just ('1', "a"))
        eq (runParser (satisfy isDigit) "a1") Nothing
        eq (runParser (satisfy isDigit) "") Nothing
        eq (runParser (char 'a') "ab") (Just ('a', "b"))
        eq (runParser (char 'a') "ba") Nothing
        eq (runParser (some (satisfy isDigit)) "123abc") (Just ("123", "abc"))
        eq (runParser (some (satisfy isDigit)) "abc") Nothing
        eq (runParser (many (satisfy isDigit)) "abc") (Just ("", "abc"))
    , test "spaces, token and symbol skip whitespace" $ do
        eq (runParser spaces "") (Just ((), ""))
        eq (runParser spaces " \t\n x ") (Just ((), "x "))
        eq (runParser (token (char 'a')) "a   b") (Just ('a', "b"))
        eq (runParser (symbol '+') "+  1") (Just ('+', "1"))
        eq (runParser (symbol '+') "-1") Nothing
    , test "number reads digits and trailing spaces" $ do
        eq (runParser number "042 rest") (Just (42, "rest"))
        eq (runParser number "7") (Just (7, ""))
        eq (runParser number "x") Nothing
    , test "chainl1 combines from the left" $ do
        let minus = (-) <$ symbol '-'
        eq (runParser (number `chainl1` minus) "10 - 3 - 2") (Just (5, ""))
        eq (runParser (number `chainl1` minus) "10") (Just (10, ""))
        eq (runParser (number `chainl1` minus) "10 - ") (Just (10, "- "))
    , test "precedence and parentheses" $ do
        eq (evaluate "1 + 2 * 3") (Just 7)
        eq (evaluate "(1 + 2) * 3") (Just 9)
        eq (evaluate "2 * (3 + 4) * 5") (Just 70)
    , test "operators of equal precedence group from the left" $ do
        eq (evaluate "10 - 3 - 2") (Just 5)
        eq (evaluate "100 / 10 / 5") (Just 2)
    , test "division rounds down, and dividing by zero gives Nothing" $ do
        eq (evaluate "7 / 2") (Just 3)
        eq (evaluate "(1 - 8) / 2") (Just (-4))
        eq (evaluate "1 / 0") Nothing
        eq (evaluate "1 / (2 - 2)") Nothing
    , test "whitespace around tokens" $ do
        eq (evaluate "  1+2  ") (Just 3)
        eq (evaluate "( 4 )") (Just 4)
    , test "syntax errors give Nothing" $
        mapM_ (\s -> eqMsg (show s) (evaluate s) Nothing) ["", "1 +", "(1 + 2", "1 2", "a"]
    , test "1,000 nested parentheses" $
        eq (evaluate (replicate 1000 '(' ++ "1" ++ replicate 1000 ')')) (Just 1)
    ]
