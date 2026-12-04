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

type Timestamp = Int

type AccountId = String

type Cents = Int

-- | A ledger of accounts in integer cents. It is a pure value: every
-- operation takes the ledger last and returns its result with the updated
-- ledger. Timestamps strictly increase from call to call.
data Ledger = Ledger -- TODO: replace with your representation

-- | A ledger with no accounts.
empty :: Ledger
empty = error "TODO: implement empty"

-- Level 1

-- | Opens an account with balance 0. False if the id already exists.
createAccount :: Timestamp -> AccountId -> Ledger -> (Bool, Ledger)
createAccount = error "TODO: implement createAccount"

-- | Adds cents and returns the new balance, or Nothing if the account is missing.
deposit :: Timestamp -> AccountId -> Cents -> Ledger -> (Maybe Cents, Ledger)
deposit = error "TODO: implement deposit"

-- | Moves cents from the first account to the second and returns the first
-- account's balance. Nothing, with nothing changed, if either account is
-- missing, they are the same account, or the source holds too little.
transfer :: Timestamp -> AccountId -> AccountId -> Cents -> Ledger -> (Maybe Cents, Ledger)
transfer = error "TODO: implement transfer"

-- Level 2

-- | Up to n accounts as "id(total)", by total outgoing descending, then id.
topSpenders :: Timestamp -> Int -> Ledger -> ([String], Ledger)
topSpenders = error "TODO: implement topSpenders"

-- Level 3

-- | Like transfer, but a repeated key replays the stored result instead of
-- moving money again. The same key with different arguments gives Nothing.
transferOnce :: Timestamp -> String -> AccountId -> AccountId -> Cents -> Ledger -> (Maybe Cents, Ledger)
transferOnce = error "TODO: implement transferOnce"

-- Level 4

-- | Schedules cents to leave the account at timestamp + delay. Returns
-- "payment1", "payment2", ..., or Nothing if the account is missing.
schedulePayment :: Timestamp -> AccountId -> Cents -> Int -> Ledger -> (Maybe String, Ledger)
schedulePayment = error "TODO: implement schedulePayment"

-- | Cancels a pending payment owned by the account. False if the payment is
-- unknown, already ran or was dropped, or belongs to another account.
cancelPayment :: Timestamp -> AccountId -> String -> Ledger -> (Bool, Ledger)
cancelPayment = error "TODO: implement cancelPayment"
