{-# LANGUAGE ScopedTypeVariables #-}
-- Test helpers for Haskell exercises. The server copies this file next to
-- your Solution.hs and the exercise's tests (Main.hs).
module Dojo (Test, test, eq, eqMsg, check, within, runTests) where

import Control.Exception
import Control.Monad (unless, when)
import Data.List (intercalate)
import System.CPUTime (getCPUTime)
import System.IO

newtype Failure = Failure String

instance Show Failure where
  show (Failure m) = m

instance Exception Failure

data Test = Test String (IO ())

test :: String -> IO () -> Test
test = Test

-- | Fails unless actual == expected. Argument order: actual, then expected.
eq :: (Eq a, Show a) => a -> a -> IO ()
eq = eqMsg ""

eqMsg :: (Eq a, Show a) => String -> a -> a -> IO ()
eqMsg label actual expected = do
  same <- evaluate (actual == expected)
  unless same $ do
    a <- safeShow actual
    e <- safeShow expected
    let prefix = if null label then "" else label ++ ": "
    throwIO (Failure (prefix ++ "expected " ++ e ++ ", got " ++ a))

check :: Bool -> String -> IO ()
check ok msg = do
  okNow <- evaluate ok
  unless okNow $ throwIO (Failure msg)

-- | Fails unless the action finishes within ms milliseconds of CPU time.
-- Force the result inside the action (for example with eq or evaluate).
within :: Integer -> String -> IO a -> IO a
within ms what action = do
  start <- getCPUTime
  r <- action
  end <- getCPUTime
  let took = (end - start) `div` 1000000000
  when (took > ms) $
    throwIO (Failure (what ++ " took " ++ show took ++ " ms; the limit is " ++ show ms ++ " ms"))
  pure r

runTests :: [Test] -> IO ()
runTests tests = do
  hSetBuffering stdout LineBuffering
  emit ["PLAN", show (length tests)]
  mapM_ runOne tests
  emit ["DONE"]

runOne :: Test -> IO ()
runOne (Test name body) = do
  emit ["START", name]
  r <- try body
  case r of
    Right () -> emit ["PASS", name]
    Left (e :: SomeException) -> do
      msg <- describe e
      emit ["FAIL", name, msg]

describe :: SomeException -> IO String
describe e = do
  let raw = case fromException e of
        Just (Failure m) -> m
        Nothing -> case fromException e of
          Just (ErrorCall m) -> "error: " ++ m
          Nothing -> "exception: " ++ displayException e
  r <- try (evaluate (length raw))
  pure $ case r of
    Right _ -> raw
    Left (_ :: SomeException) -> "exception (message could not be shown)"

safeShow :: Show a => a -> IO String
safeShow x = do
  let s = show x
  r <- try (evaluate (length s))
  pure $ case r of
    Right n | n > 400 -> take 400 s ++ "..."
    Right _ -> s
    Left (err :: SomeException) -> "<exception while showing value: " ++ takeWhile (/= '\n') (displayException err) ++ ">"

emit :: [String] -> IO ()
emit parts = do
  putStrLn (intercalate "\t" ("@@DOJO" : map escape parts))
  hFlush stdout

escape :: String -> String
escape = concatMap esc
  where
    esc '\\' = "\\\\"
    esc '\t' = "\\t"
    esc '\r' = "\\r"
    esc '\n' = "\\n"
    esc c = [c]
