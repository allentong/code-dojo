{-# LANGUAGE BangPatterns #-}

module Main (main) where

import Control.Monad (foldM_, void)
import Control.Monad.State.Strict (StateT, evalStateT, lift, state)
import Data.List (foldl')
import Dojo
import qualified Solution as L

-- | A test scenario: ledger calls that thread the ledger from one to the next.
type Scenario = StateT L.Ledger IO

-- | Runs one ledger call and checks its result.
expect :: (Eq a, Show a) => String -> (L.Ledger -> (a, L.Ledger)) -> a -> Scenario ()
expect label call expected = do
  actual <- state call
  lift (eqMsg label actual expected)

-- | Runs one ledger call and ignores its result.
step :: (L.Ledger -> (a, L.Ledger)) -> Scenario ()
step = void . state

-- | Runs a scenario on a ledger with these accounts, created and funded at
-- timestamps 1, 2, 3, ... Scenarios continue from timestamp 10.
funded :: [(String, Int)] -> Scenario () -> IO ()
funded balances scenario = evalStateT (foldM_ open 1 balances >> scenario) L.empty
  where
    open ts (acct, cents) = do
      step (L.createAccount ts acct)
      if cents > 0
        then step (L.deposit (ts + 1) acct cents) >> pure (ts + 2)
        else pure (ts + 1)

fresh :: Scenario () -> IO ()
fresh = funded []

accountName :: Int -> String
accountName n = "acct-" ++ show n

-- | The timing test's workload: 50,000 payments scheduled ahead, then 50,000
-- mixed calls, from a seeded generator. Returns (successful calls, checksum,
-- top 3 spenders).
workload :: (Int, Int, [String])
workload = loop 0 1 (2 * accountCount) 0 0 ("", "") (foldl' open L.empty [0 .. accountCount - 1])
  where
    accountCount = 1000
    ahead = 50000
    mixed = 50000
    open l n =
      let l' = snd (L.createAccount (2 * n + 1) (accountName n) l)
       in snd (L.deposit (2 * n + 2) (accountName n) 1000 l')
    loop :: Int -> Int -> Int -> Int -> Int -> (String, String) -> L.Ledger -> (Int, Int, [String])
    loop !i !seed !ts !successes !checksum lastPayment !l
      | i == ahead + mixed = (successes, checksum, fst (L.topSpenders (ts + 1) 3 l))
      | otherwise = case kind of
          1 -> counted (L.transfer ts' a b cents l)
          2 -> counted (L.transferOnce ts' ("key-" ++ show (seed' `mod` 10000)) a b cents l)
          3 -> case L.cancelPayment ts' owner pid l of
            (True, l') -> next (successes + 1) checksum lastPayment l'
            (False, l') -> next successes checksum lastPayment l'
          4 -> counted (L.deposit ts' a cents l)
          _ -> case L.schedulePayment ts' a cents (1 + seed' `mod` 200000) l of
            (Just p, l') -> next successes checksum (a, p) l'
            (Nothing, l') -> next successes checksum lastPayment l'
      where
        kind = if i < ahead then 0 else i `mod` 5 :: Int
        seed' = seed * 48271 `mod` 2147483647
        ts' = ts + 1
        a = accountName (seed' `mod` accountCount)
        b = accountName (seed' `div` accountCount `mod` accountCount)
        cents = seed' `div` 1000000 `mod` 1000 + 1
        (owner, pid) = lastPayment
        next = loop (i + 1) seed' ts'
        counted (Just r, l') = next (successes + 1) ((checksum + r) `mod` 1000000007) lastPayment l'
        counted (Nothing, l') = next successes checksum lastPayment l'

main :: IO ()
main =
  runTests
    [ test "L1 create accounts" $ fresh $ do
        expect "create acct-1" (L.createAccount 1 "acct-1") True
        expect "create acct-2" (L.createAccount 2 "acct-2") True
        expect "create acct-1 again" (L.createAccount 3 "acct-1") False
    , test "L1 deposits return the new balance" $ fresh $ do
        step (L.createAccount 1 "acct-1")
        expect "deposit 500" (L.deposit 2 "acct-1" 500) (Just 500)
        expect "deposit 1250" (L.deposit 3 "acct-1" 1250) (Just 1750)
    , test "L1 deposit to a missing account" $ fresh $ do
        expect "deposit before the account exists" (L.deposit 1 "acct-9" 100) Nothing
        expect "the deposit did not create the account" (L.createAccount 2 "acct-9") True
        expect "a new account starts at 0" (L.deposit 3 "acct-9" 100) (Just 100)
    , test "L1 transfer returns the source balance" $ funded [("ada", 1000), ("grace", 0)] $ do
        expect "ada after the transfer" (L.transfer 10 "ada" "grace" 300) (Just 700)
        expect "grace received 300" (L.deposit 11 "grace" 1) (Just 301)
        expect "a transfer can empty the account" (L.transfer 12 "grace" "ada" 301) (Just 0)
        expect "ada received 301" (L.deposit 13 "ada" 1) (Just 1002)
    , test "L1 transfer with insufficient funds changes nothing" $ funded [("ada", 100), ("grace", 0)] $ do
        expect "transfer 101 of 100" (L.transfer 10 "ada" "grace" 101) Nothing
        expect "ada unchanged" (L.deposit 11 "ada" 1) (Just 101)
        expect "grace unchanged" (L.deposit 12 "grace" 1) (Just 1)
    , test "L1 transfer needs two different existing accounts" $ funded [("ada", 100)] $ do
        expect "missing target" (L.transfer 10 "ada" "linus" 10) Nothing
        expect "missing source" (L.transfer 11 "linus" "ada" 10) Nothing
        expect "same account" (L.transfer 12 "ada" "ada" 10) Nothing
        expect "ada unchanged" (L.deposit 13 "ada" 1) (Just 101)
        expect "failed transfers create no accounts" (L.createAccount 14 "linus") True
    , test "L2 top spenders by total outgoing" $ funded [("ada", 1000), ("grace", 1000), ("linus", 1000)] $ do
        step (L.transfer 10 "ada" "grace" 300)
        step (L.transfer 11 "grace" "linus" 100)
        step (L.transfer 12 "ada" "linus" 50)
        step (L.transfer 13 "linus" "ada" 500)
        expect "top 3" (L.topSpenders 14 3) ["linus(500)", "ada(350)", "grace(100)"]
        expect "top 2" (L.topSpenders 15 2) ["linus(500)", "ada(350)"]
    , test "L2 ties go to the smaller id and idle accounts count as 0" $
        funded [("acct-c", 500), ("acct-a", 0), ("acct-b", 500), ("acct-d", 0)] $ do
          step (L.transfer 10 "acct-c" "acct-a" 200)
          step (L.transfer 11 "acct-b" "acct-d" 200)
          expect "top 4" (L.topSpenders 12 4) ["acct-b(200)", "acct-c(200)", "acct-a(0)", "acct-d(0)"]
    , test "L2 n larger than the number of accounts" $ fresh $ do
        expect "no accounts yet" (L.topSpenders 1 5) []
        step (L.createAccount 2 "ada")
        expect "one account" (L.topSpenders 3 5) ["ada(0)"]
    , test "L2 deposits, incoming money and failed transfers are not spending" $ funded [("ada", 1000), ("grace", 0)] $ do
        expect "too much" (L.transfer 10 "ada" "grace" 5000) Nothing
        expect "same account" (L.transfer 11 "ada" "ada" 10) Nothing
        expect "grace has nothing" (L.transfer 12 "grace" "ada" 1) Nothing
        expect "after failed transfers" (L.topSpenders 13 2) ["ada(0)", "grace(0)"]
        expect "ada pays grace" (L.transfer 14 "ada" "grace" 400) (Just 600)
        expect "grace pays it back" (L.transfer 15 "grace" "ada" 400) (Just 0)
        expect "after two transfers" (L.topSpenders 16 2) ["ada(400)", "grace(400)"]
    , test "L3 the first call with a key transfers" $ funded [("ada", 1000), ("grace", 0)] $ do
        expect "key-1" (L.transferOnce 10 "key-1" "ada" "grace" 300) (Just 700)
        expect "key-2 with the same arguments" (L.transferOnce 11 "key-2" "ada" "grace" 300) (Just 400)
        expect "grace received both" (L.deposit 12 "grace" 1) (Just 601)
    , test "L3 a retry returns the stored result and moves nothing" $ funded [("ada", 1000), ("grace", 0)] $ do
        expect "first call" (L.transferOnce 10 "key-1" "ada" "grace" 300) (Just 700)
        expect "deposit 50" (L.deposit 11 "ada" 50) (Just 750)
        expect "retry returns the stored balance" (L.transferOnce 12 "key-1" "ada" "grace" 300) (Just 700)
        expect "second retry" (L.transferOnce 13 "key-1" "ada" "grace" 300) (Just 700)
        expect "ada paid once" (L.deposit 14 "ada" 1) (Just 751)
        expect "grace received once" (L.deposit 15 "grace" 1) (Just 301)
        expect "top spender" (L.topSpenders 16 1) ["ada(300)"]
    , test "L3 a reused key with different arguments returns none" $ funded [("ada", 1000), ("grace", 0), ("linus", 0)] $ do
        expect "first call" (L.transferOnce 10 "key-1" "ada" "grace" 300) (Just 700)
        expect "different amount" (L.transferOnce 11 "key-1" "ada" "grace" 301) Nothing
        expect "different target" (L.transferOnce 12 "key-1" "ada" "linus" 300) Nothing
        expect "different source" (L.transferOnce 13 "key-1" "grace" "ada" 300) Nothing
        expect "nothing moved" (L.deposit 14 "ada" 1) (Just 701)
        expect "the original call still replays" (L.transferOnce 15 "key-1" "ada" "grace" 300) (Just 700)
    , test "L3 failed transfers are stored too" $ funded [("ada", 100), ("grace", 0)] $ do
        expect "insufficient funds" (L.transferOnce 10 "key-1" "ada" "grace" 500) Nothing
        expect "deposit 1000" (L.deposit 11 "ada" 1000) (Just 1100)
        expect "retry of a failed key" (L.transferOnce 12 "key-1" "ada" "grace" 500) Nothing
        expect "a new key can succeed" (L.transferOnce 13 "key-2" "ada" "grace" 500) (Just 600)
    , test "L3 keys don't affect plain transfers" $ funded [("ada", 500)] $ do
        expect "grace doesn't exist yet" (L.transferOnce 10 "key-1" "ada" "grace" 100) Nothing
        expect "create grace" (L.createAccount 11 "grace") True
        expect "key-1 stays failed" (L.transferOnce 12 "key-1" "ada" "grace" 100) Nothing
        expect "plain transfer" (L.transfer 13 "ada" "grace" 100) (Just 400)
        expect "plain transfers never replay" (L.transfer 14 "ada" "grace" 100) (Just 300)
    , test "L4 payment ids count up across accounts" $ funded [("ada", 1000), ("grace", 1000)] $ do
        expect "ada" (L.schedulePayment 10 "ada" 100 50) (Just "payment1")
        expect "grace" (L.schedulePayment 11 "grace" 100 50) (Just "payment2")
        expect "missing account" (L.schedulePayment 12 "linus" 100 50) Nothing
        expect "a failed call uses no id" (L.schedulePayment 13 "ada" 100 50) (Just "payment3")
    , test "L4 a payment runs once its time comes" $ funded [("ada", 1000)] $ do
        expect "due at 15" (L.schedulePayment 10 "ada" 300 5) (Just "payment1")
        expect "not due yet" (L.deposit 14 "ada" 1) (Just 1001)
        expect "ran before topSpenders at 15" (L.topSpenders 15 1) ["ada(300)"]
        expect "ran exactly once" (L.deposit 16 "ada" 1) (Just 702)
    , test "L4 funds are checked when the payment runs" $ funded [("ada", 0)] $ do
        expect "due at 20, balance 0" (L.schedulePayment 10 "ada" 500 10) (Just "payment1")
        expect "scheduling holds nothing back" (L.deposit 11 "ada" 800) (Just 800)
        expect "ran at 20" (L.deposit 20 "ada" 1) (Just 301)
    , test "L4 due payments run by due time, then by creation" $ funded [("ada", 100)] $ do
        expect "due at 30" (L.schedulePayment 10 "ada" 60 20) (Just "payment1")
        expect "due at 25" (L.schedulePayment 11 "ada" 50 14) (Just "payment2")
        -- At 40 both are due. payment2 runs first and leaves 50, too little for payment1.
        expect "after the first pair" (L.deposit 40 "ada" 1) (Just 51)
        expect "due at 50" (L.schedulePayment 41 "ada" 30 9) (Just "payment3")
        expect "also due at 50" (L.schedulePayment 42 "ada" 40 8) (Just "payment4")
        -- Same due time: payment3 was created first, runs, and leaves 21 for payment4.
        expect "after the second pair" (L.deposit 60 "ada" 1) (Just 22)
        expect "top spender" (L.topSpenders 61 1) ["ada(80)"]
    , test "L4 a payment the balance can't cover is dropped" $ funded [("ada", 100)] $ do
        expect "due at 20" (L.schedulePayment 10 "ada" 500 10) (Just "payment1")
        expect "skipped at 20" (L.deposit 20 "ada" 1) (Just 101)
        expect "deposit 1000" (L.deposit 21 "ada" 1000) (Just 1101)
        expect "never retried" (L.deposit 40 "ada" 1) (Just 1102)
        expect "nothing left to cancel" (L.cancelPayment 41 "ada" "payment1") False
        expect "top spender" (L.topSpenders 42 1) ["ada(0)"]
    , test "L4 cancel a pending payment" $ funded [("ada", 1000), ("grace", 0)] $ do
        expect "due at 20" (L.schedulePayment 10 "ada" 300 10) (Just "payment1")
        expect "another account's payment" (L.cancelPayment 11 "grace" "payment1") False
        expect "unknown id" (L.cancelPayment 12 "ada" "payment9") False
        expect "cancel" (L.cancelPayment 13 "ada" "payment1") True
        expect "already cancelled" (L.cancelPayment 14 "ada" "payment1") False
        expect "a cancelled payment never runs" (L.deposit 30 "ada" 1) (Just 1001)
    , test "L4 payments run before the operation at their timestamp" $ funded [("ada", 1000), ("grace", 100)] $ do
        expect "due at 20" (L.schedulePayment 10 "ada" 300 10) (Just "payment1")
        expect "it already ran at 20" (L.cancelPayment 20 "ada" "payment1") False
        expect "due at 30" (L.schedulePayment 21 "grace" 80 9) (Just "payment2")
        expect "the payment left grace 20" (L.transfer 30 "grace" "ada" 50) Nothing
        expect "grace sends the rest" (L.transferOnce 31 "key-1" "grace" "ada" 20) (Just 0)
        expect "top spenders" (L.topSpenders 32 2) ["ada(300)", "grace(100)"]
    , test "L4 100,000 operations with up to 43,000 pending payments" $
        within 3000 "100,000 operations" $
          eq workload (30752, 27967944, ["acct-551(16068)", "acct-144(14783)", "acct-960(14277)"])
    ]
