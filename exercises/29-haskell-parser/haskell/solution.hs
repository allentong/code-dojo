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
import Control.Monad (guard)
import Data.Char (isDigit, isSpace)

newtype Parser a = Parser {runParser :: String -> Maybe (a, String)}

-- The instances do their plumbing in the Maybe monad.
instance Functor Parser where
  fmap f (Parser p) = Parser $ \s -> do
    (a, rest) <- p s
    pure (f a, rest)

instance Applicative Parser where
  pure a = Parser $ \s -> Just (a, s)
  Parser pf <*> Parser pa = Parser $ \s -> do
    (f, rest) <- pf s
    (a, rest') <- pa rest
    pure (f a, rest')

instance Monad Parser where
  Parser p >>= f = Parser $ \s -> do
    (a, rest) <- p s
    runParser (f a) rest

instance Alternative Parser where
  empty = Parser (const Nothing)
  Parser p <|> Parser q = Parser $ \s -> p s <|> q s

satisfy :: (Char -> Bool) -> Parser Char
satisfy ok = Parser $ \s -> case s of
  c : rest | ok c -> Just (c, rest)
  _ -> Nothing

char :: Char -> Parser Char
char c = satisfy (== c)

spaces :: Parser ()
spaces = () <$ many (satisfy isSpace)

token :: Parser a -> Parser a
token p = p <* spaces

symbol :: Char -> Parser Char
symbol = token . char

number :: Parser Int
number = token (read <$> some (satisfy isDigit))

chainl1 :: Parser a -> Parser (a -> a -> a) -> Parser a
chainl1 p op = p >>= rest
  where
    rest acc = (do f <- op; x <- p; rest (f acc x)) <|> pure acc

expr :: Parser Int
expr = term `chainl1` ((+) <$ symbol '+' <|> (-) <$ symbol '-')

-- | The same loop as chainl1, written out so that dividing by zero can fail.
term :: Parser Int
term = factor >>= rest
  where
    rest acc = ((times acc <|> divide acc) >>= rest) <|> pure acc
    times acc = (acc *) <$> (symbol '*' *> factor)
    divide acc = do
      d <- symbol '/' *> factor
      guard (d /= 0)
      pure (acc `div` d)

factor :: Parser Int
factor = number <|> (symbol '(' *> expr <* symbol ')')

evaluate :: String -> Maybe Int
evaluate input = case runParser (spaces *> expr) input of
  Just (n, "") -> Just n
  _ -> Nothing
