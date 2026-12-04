module Solution
  ( Parser (..)
  , satisfy
  , char
  , spaces
  , token
  , symbol
  , number
  , chainl1
  , expr
  , evaluate
  ) where

import Control.Applicative
import Data.Char (isDigit, isSpace)

-- | Runs on the input and returns the result with the rest of the input, or
-- Nothing when it fails.
newtype Parser a = Parser {runParser :: String -> Maybe (a, String)}

instance Functor Parser where
  fmap = error "TODO: fmap"

instance Applicative Parser where
  pure = error "TODO: pure"
  (<*>) = error "TODO: <*>"

instance Monad Parser where
  (>>=) = error "TODO: >>="

instance Alternative Parser where
  empty = error "TODO: empty"
  (<|>) = error "TODO: <|>"

-- | Consumes one character that matches the predicate.
satisfy :: (Char -> Bool) -> Parser Char
satisfy = error "TODO: implement satisfy"

-- | Consumes exactly this character.
char :: Char -> Parser Char
char = error "TODO: implement char"

-- | Skips zero or more whitespace characters.
spaces :: Parser ()
spaces = error "TODO: implement spaces"

-- | Runs p, then skips any whitespace after it.
token :: Parser a -> Parser a
token = error "TODO: implement token"

-- | The character c as a token: token (char c).
symbol :: Char -> Parser Char
symbol = error "TODO: implement symbol"

-- | One or more digits as an Int, then any trailing whitespace.
number :: Parser Int
number = error "TODO: implement number"

-- | One or more p separated by op, combined from the left:
-- "1 - 2 - 3" means (1 - 2) - 3.
chainl1 :: Parser a -> Parser (a -> a -> a) -> Parser a
chainl1 = error "TODO: implement chainl1"

-- | An arithmetic expression with + - * / and parentheses (see the README).
expr :: Parser Int
expr = error "TODO: implement expr"

-- | Skips leading spaces, parses an expr and requires the whole input to be
-- used. Nothing on a syntax error or a division by zero.
evaluate :: String -> Maybe Int
evaluate = error "TODO: implement evaluate"
