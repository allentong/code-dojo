module Solution
  ( Ledger
  , Timestamp
  , AccountId
  , Cents
  , empty
  , createAccount
  , deposit
  , transfer
  , topSpenders
  , transferOnce
  , schedulePayment
  , cancelPayment
  ) where

import Control.Monad (guard)
import qualified Data.IntMap.Strict as IntMap
import Data.List (sortOn, stripPrefix)
import qualified Data.Map.Strict as Map
import Data.Ord (Down (..))
import Text.Read (readMaybe)

type Timestamp = Int

type AccountId = String

type Cents = Int

data Account = Account {balance :: !Cents, outgoing :: !Cents}

-- | The arguments of a transferOnce call and the result it returned.
data OnceCall = OnceCall !AccountId !AccountId !Cents !(Maybe Cents)

data Payment = Payment {payer :: !AccountId, amount :: !Cents}

-- | Pending payments sit in `queue`, keyed by (due time, payment number), so
-- the smallest key runs next. `dueTimes` gives a pending payment's due time
-- by its number, which is how cancelPayment finds its key in the queue.
data Ledger = Ledger
  { accounts :: !(Map.Map AccountId Account)
  , onceCalls :: !(Map.Map String OnceCall)
  , queue :: !(Map.Map (Timestamp, Int) Payment)
  , dueTimes :: !(IntMap.IntMap Timestamp)
  , paymentCount :: !Int
  }

empty :: Ledger
empty = Ledger Map.empty Map.empty Map.empty IntMap.empty 0

createAccount :: Timestamp -> AccountId -> Ledger -> (Bool, Ledger)
createAccount ts acct = at ts $ \l ->
  if Map.member acct (accounts l)
    then (False, l)
    else (True, l {accounts = Map.insert acct (Account 0 0) (accounts l)})

deposit :: Timestamp -> AccountId -> Cents -> Ledger -> (Maybe Cents, Ledger)
deposit ts acct cents = at ts $ \l -> case Map.lookup acct (accounts l) of
  Nothing -> (Nothing, l)
  Just a ->
    let a' = a {balance = balance a + cents}
     in (Just (balance a'), l {accounts = Map.insert acct a' (accounts l)})

transfer :: Timestamp -> AccountId -> AccountId -> Cents -> Ledger -> (Maybe Cents, Ledger)
transfer ts from to cents = at ts (move from to cents)

topSpenders :: Timestamp -> Int -> Ledger -> ([String], Ledger)
topSpenders ts n = at ts $ \l ->
  let ranked = sortOn (\(acct, a) -> (Down (outgoing a), acct)) (Map.toList (accounts l))
   in ([acct ++ "(" ++ show (outgoing a) ++ ")" | (acct, a) <- take n ranked], l)

transferOnce :: Timestamp -> String -> AccountId -> AccountId -> Cents -> Ledger -> (Maybe Cents, Ledger)
transferOnce ts key from to cents = at ts $ \l -> case Map.lookup key (onceCalls l) of
  Just (OnceCall from' to' cents' result)
    | (from', to', cents') == (from, to, cents) -> (result, l)
    | otherwise -> (Nothing, l)
  Nothing ->
    let (result, l') = move from to cents l
     in (result, l' {onceCalls = Map.insert key (OnceCall from to cents result) (onceCalls l')})

schedulePayment :: Timestamp -> AccountId -> Cents -> Int -> Ledger -> (Maybe String, Ledger)
schedulePayment ts acct cents delay = at ts $ \l ->
  if Map.notMember acct (accounts l)
    then (Nothing, l)
    else
      let n = paymentCount l + 1
          due = ts + delay
       in ( Just ("payment" ++ show n)
          , l
              { queue = Map.insert (due, n) (Payment acct cents) (queue l)
              , dueTimes = IntMap.insert n due (dueTimes l)
              , paymentCount = n
              }
          )

cancelPayment :: Timestamp -> AccountId -> String -> Ledger -> (Bool, Ledger)
cancelPayment ts acct pid = at ts $ \l -> case queueKey pid l of
  Just key
    | fmap payer (Map.lookup key (queue l)) == Just acct -> (True, unqueue key l)
  _ -> (False, l)

-- | The queue key of a pending payment, from its id "payment<number>".
queueKey :: String -> Ledger -> Maybe (Timestamp, Int)
queueKey pid l = do
  digits <- stripPrefix "payment" pid
  n <- readMaybe digits
  guard (show n == digits)
  due <- IntMap.lookup n (dueTimes l)
  pure (due, n)

unqueue :: (Timestamp, Int) -> Ledger -> Ledger
unqueue key@(_, n) l = l {queue = Map.delete key (queue l), dueTimes = IntMap.delete n (dueTimes l)}

-- | Runs the payments due at ts, then the operation.
at :: Timestamp -> (Ledger -> (a, Ledger)) -> Ledger -> (a, Ledger)
at ts op = op . runDue ts

-- | Runs every pending payment due at or before ts, in queue order.
runDue :: Timestamp -> Ledger -> Ledger
runDue ts l = case Map.lookupMin (queue l) of
  Just (key@(due, _), p) | due <= ts -> runDue ts (pay p (unqueue key l))
  _ -> l

-- | Takes the payment from its account, or drops it if the balance is too low.
pay :: Payment -> Ledger -> Ledger
pay (Payment acct cents) l = case Map.lookup acct (accounts l) of
  Just a
    | balance a >= cents ->
        l {accounts = Map.insert acct (Account (balance a - cents) (outgoing a + cents)) (accounts l)}
  _ -> l

-- | A transfer with no timestamp: checks everything before changing anything.
move :: AccountId -> AccountId -> Cents -> Ledger -> (Maybe Cents, Ledger)
move from to cents l = case (Map.lookup from (accounts l), Map.lookup to (accounts l)) of
  (Just src, Just dst)
    | from /= to && balance src >= cents ->
        let src' = Account (balance src - cents) (outgoing src + cents)
            dst' = dst {balance = balance dst + cents}
         in (Just (balance src'), l {accounts = Map.insert from src' (Map.insert to dst' (accounts l))})
  _ -> (Nothing, l)
