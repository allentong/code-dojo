# Payments ledger

You're building the money side of a small payments app. Accounts hold balances in whole cents. Every change goes through one ledger, which moves money, reports the top spenders, handles retried requests and runs scheduled payments.

The task has four levels. Each level adds to the API of the one before, so finish a level before you read the next. A level's tests start with `L1 `, `L2 `, and so on.

Every call gets a timestamp `ts`, a 64-bit integer. Timestamps strictly increase from one call to the next. Levels 1 to 3 don't use them yet. Amounts are positive integers in cents. Where a call can fail it returns none; each starter shows how your language spells that.

## Level 1: accounts and transfers

- `createAccount(ts, id)` opens an account with balance 0 and returns true. It returns false if the id already exists.
- `deposit(ts, id, cents)` adds `cents` and returns the new balance, or none if the account doesn't exist.
- `transfer(ts, from, to, cents)` moves `cents` from one account to another and returns the source balance after the move. It returns none if either account is missing, `from` and `to` are the same, or the source holds less than `cents`. A failed transfer changes nothing.

```
createAccount(1, "ada")              -> true
createAccount(2, "grace")            -> true
createAccount(3, "ada")              -> false
deposit(4, "ada", 1000)              -> 1000
transfer(5, "ada", "grace", 300)     -> 700
transfer(6, "grace", "ada", 500)     -> none     grace holds only 300
deposit(7, "linus", 100)             -> none     no such account
```

## Level 2: top spenders

- `topSpenders(ts, n)` returns up to `n` accounts as `"id(total)"`, where total is all the money that has left the account: successful transfers and, from Level 4, payments that ran. Deposits, money received and failed transfers don't count.
- The highest total comes first. Equal totals go in id order, compared as plain strings. Include accounts that never spent anything, with a total of 0.

```
ada, grace and linus each hold 1000
transfer(10, "ada", "grace", 300)
transfer(11, "grace", "linus", 100)
transfer(12, "ada", "linus", 50)
transfer(13, "linus", "ada", 500)
topSpenders(14, 3)    -> ["linus(500)", "ada(350)", "grace(100)"]
topSpenders(15, 2)    -> ["linus(500)", "ada(350)"]
```

## Level 3: safe retries

A client that times out sends the same request again. An idempotency key makes that safe. The retry gets the first answer instead of moving the money twice.

- The first `transferOnce(ts, key, from, to, cents)` call with a key works like `transfer` and remembers its arguments and its result.
- A later call with the same key and the same `from`, `to` and `cents` moves nothing and returns the stored result, even if the balances changed since.
- The same key with different arguments returns none and changes nothing.
- The ledger remembers failed calls too. Retrying a key whose first call failed returns none, even if the transfer would succeed now.
- Keys belong to `transferOnce`. A plain `transfer` never looks at them.

```
ada holds 1000, grace 0
transferOnce(10, "key-1", "ada", "grace", 300)   -> 700
deposit(11, "ada", 50)                           -> 750
transferOnce(12, "key-1", "ada", "grace", 300)   -> 700     replayed, nothing moves
transferOnce(13, "key-1", "ada", "grace", 301)   -> none    same key, different call
```

## Level 4: scheduled payments

- `schedulePayment(ts, id, cents, delay)` schedules `cents` to leave account `id` at time `ts + delay`, where `delay` is at least 1. It returns a payment id: `"payment1"`, `"payment2"`, ..., counted across all accounts. It returns none if the account doesn't exist, and a failed call uses up no number.
- Every call first runs all payments due at or before its own `ts`, in order of due time, then creation order. Only then does it do its own work. So a payment due at 20 has already run when a call at 20 arrives.
- The ledger checks funds when a payment runs, not when it's scheduled. If the balance is too small at that moment, it drops the payment and never retries it.
- A payment that runs counts as outgoing for `topSpenders`. The money leaves the ledger; a payment has no receiving account.
- `cancelPayment(ts, id, paymentId)` cancels a pending payment of account `id` and returns true. It returns false if the payment doesn't exist, already ran, was dropped, was already cancelled, or belongs to another account.

```
ada holds 100
schedulePayment(10, "ada", 60, 20)     -> "payment1"   due at 30
schedulePayment(11, "ada", 50, 14)     -> "payment2"   due at 25
deposit(40, "ada", 1)                  -> 51           payment2 ran (100 - 50), payment1 was dropped
cancelPayment(41, "ada", "payment1")   -> false
topSpenders(42, 1)                     -> ["ada(50)"]
```

## Size

The last test makes 100,000 calls on 1,000 accounts: 50,000 payments scheduled ahead, then a mix of transfers, retries, deposits, cancels and more payments, with up to about 43,000 payments pending at once. Every call has to find the payments that are due, so looking through all pending payments on each call won't finish in time. Keep them ordered by due time so a call only touches the ones it runs.

In Haskell the ledger is a persistent value. Each function takes the ledger last and returns its result paired with the new ledger.
