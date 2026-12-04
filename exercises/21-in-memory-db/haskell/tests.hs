{-# LANGUAGE BangPatterns #-}

module Main (main) where

import Data.Function ((&))
import Dojo
import Solution (Db)
import qualified Solution as Db

-- | Delete inside a pipeline, when the Bool doesn't matter.
del :: Int -> String -> String -> Db -> Db
del ts key field = snd . Db.delete ts key field

-- | Backup inside a pipeline, when the count doesn't matter.
save :: Int -> Db -> Db
save ts = snd . Db.backup ts

-- | Seeded workload: (hits, deleted, scanned rows, characters, backed up records).
workload :: (Int, Int, Int, Int, Int)
workload = go 1 1 Db.empty 0 0 0 0 0
  where
    go :: Int -> Int -> Db -> Int -> Int -> Int -> Int -> Int -> (Int, Int, Int, Int, Int)
    go !ts !state !db !hits !deleted !scanned !chars !backedUp
      | ts > 100000 = (hits, deleted, scanned, chars, backedUp)
      | ts `mod` 10000 == 0 =
          let (n, db') = Db.backup ts db in next db' hits deleted scanned chars (backedUp + n)
      | ts == 55555 = next (Db.restore ts 35000 db) hits deleted scanned chars backedUp
      | ts == 88888 = next (Db.restore ts 70000 db) hits deleted scanned chars backedUp
      | op < 8 = next (Db.set ts key field ('v' : show ts) db) hits deleted scanned chars backedUp
      | op < 11 =
          let ttl = 1 + state' `mod` 3000
           in next (Db.setWithTtl ts key field ('t' : show ts) ttl db) hits deleted scanned chars backedUp
      | op < 15 = case Db.get ts key field db of
          Just v -> next db (hits + 1) deleted scanned (chars + length v) backedUp
          Nothing -> next db hits deleted scanned chars backedUp
      | op < 17 =
          let (ok, db') = Db.delete ts key field db
           in next db' hits (if ok then deleted + 1 else deleted) scanned chars backedUp
      | otherwise =
          let rows = if op < 19 then Db.scan ts key db else Db.scanPrefix ts key "f1" db
           in next db hits deleted (scanned + length rows) (chars + sum (map length rows)) backedUp
      where
        state' = state * 48271 `mod` 2147483647
        key = 'k' : show (state' `mod` 2000)
        field = 'f' : show (state' `div` 2000 `mod` 50)
        op = state' `div` 100000 `mod` 20
        next = go (ts + 1) state'

main :: IO ()
main =
  runTests
    [ test "L1 get on an empty database is Nothing" $
        eq (Db.get 1 "user-1" "name" Db.empty) Nothing
    , test "L1 set then get" $ do
        let db = Db.empty & Db.set 1 "user-1" "name" "ada"
        eq (Db.get 2 "user-1" "name" db) (Just "ada")
        eqMsg "other field" (Db.get 3 "user-1" "city" db) Nothing
        eqMsg "other key" (Db.get 4 "user-2" "name" db) Nothing
    , test "L1 set replaces a value" $ do
        let db = Db.empty & Db.set 1 "user-1" "name" "ada" & Db.set 2 "user-1" "name" "grace"
        eq (Db.get 3 "user-1" "name" db) (Just "grace")
    , test "L1 records are independent" $ do
        let db =
              Db.empty
                & Db.set 1 "user-1" "name" "ada"
                & Db.set 2 "user-2" "name" "grace"
                & Db.set 3 "user-1" "city" "london"
        eqMsg "user-1 name" (Db.get 4 "user-1" "name" db) (Just "ada")
        eqMsg "user-2 name" (Db.get 5 "user-2" "name" db) (Just "grace")
        eqMsg "user-2 city" (Db.get 6 "user-2" "city" db) Nothing
    , test "L1 delete removes a field" $ do
        let db = Db.empty & Db.set 1 "user-1" "name" "ada" & Db.set 2 "user-1" "city" "london"
            (first, db') = Db.delete 3 "user-1" "name" db
            (second, _) = Db.delete 6 "user-1" "name" db'
        eqMsg "first delete" first True
        eqMsg "name after delete" (Db.get 4 "user-1" "name" db') Nothing
        eqMsg "city after delete" (Db.get 5 "user-1" "city" db') (Just "london")
        eqMsg "second delete" second False
    , test "L1 delete of a missing key or field is false" $ do
        eqMsg "empty database" (fst (Db.delete 1 "user-1" "name" Db.empty)) False
        let db = Db.empty & Db.set 2 "user-1" "name" "ada"
            (missingField, db') = Db.delete 3 "user-1" "city" db
            (missingKey, db'') = Db.delete 4 "user-2" "name" db'
        eqMsg "missing field" missingField False
        eqMsg "missing key" missingKey False
        eq (Db.get 5 "user-1" "name" db'') (Just "ada")
    , test "L1 a deleted field can be set again" $ do
        let db =
              Db.empty
                & Db.set 1 "user-1" "name" "ada"
                & del 2 "user-1" "name"
                & Db.set 3 "user-1" "name" "linus"
        eq (Db.get 4 "user-1" "name" db) (Just "linus")
    , test "L2 scan lists fields sorted by name" $ do
        let db =
              Db.empty
                & Db.set 1 "user-1" "name" "ada"
                & Db.set 2 "user-1" "city" "london"
                & Db.set 3 "user-1" "age" "36"
        eq (Db.scan 4 "user-1" db) ["age(36)", "city(london)", "name(ada)"]
    , test "L2 scan of a missing key is empty" $ do
        eqMsg "empty database" (Db.scan 1 "user-1" Db.empty) []
        let db = Db.empty & Db.set 2 "user-1" "name" "ada"
        eqMsg "other key" (Db.scan 3 "user-2" db) []
    , test "L2 scan reflects updates and deletes" $ do
        let db =
              Db.empty
                & Db.set 1 "order-7" "a" "1"
                & Db.set 2 "order-7" "b" "2"
                & Db.set 3 "order-7" "c" "3"
                & Db.set 4 "order-7" "b" "20"
                & del 5 "order-7" "a"
            db' = db & del 7 "order-7" "b" & del 8 "order-7" "c"
        eqMsg "after update and delete" (Db.scan 6 "order-7" db) ["b(20)", "c(3)"]
        eqMsg "after deleting every field" (Db.scan 9 "order-7" db') []
    , test "L2 scanPrefix filters by field name" $ do
        let db =
              Db.empty
                & Db.set 1 "user-1" "name" "ada"
                & Db.set 2 "user-1" "addr_zip" "e1"
                & Db.set 3 "user-1" "age" "36"
                & Db.set 4 "user-1" "addr_city" "london"
                & Db.set 5 "user-1" "a" "x"
        eqMsg "prefix addr_" (Db.scanPrefix 6 "user-1" "addr_" db) ["addr_city(london)", "addr_zip(e1)"]
        eqMsg "prefix a" (Db.scanPrefix 7 "user-1" "a" db) ["a(x)", "addr_city(london)", "addr_zip(e1)", "age(36)"]
        eqMsg "whole field name" (Db.scanPrefix 8 "user-1" "age" db) ["age(36)"]
        eqMsg "no match" (Db.scanPrefix 9 "user-1" "zz" db) []
    , test "L2 scanPrefix with an empty prefix lists every field" $ do
        let db = Db.empty & Db.set 1 "user-1" "name" "ada" & Db.set 2 "user-1" "city" "london"
        eq (Db.scanPrefix 3 "user-1" "" db) ["city(london)", "name(ada)"]
        eqMsg "missing key" (Db.scanPrefix 4 "user-2" "" db) []
    , test "L3 a field with a TTL expires" $ do
        let db = Db.empty & Db.setWithTtl 10 "session-1" "token" "abc" 5
        eqMsg "at 11" (Db.get 11 "session-1" "token" db) (Just "abc")
        eqMsg "at 14" (Db.get 14 "session-1" "token" db) (Just "abc")
        eqMsg "at 15" (Db.get 15 "session-1" "token" db) Nothing
    , test "L3 expired fields are left out of scans" $ do
        let db =
              Db.empty
                & Db.set 1 "session-1" "user" "ada"
                & Db.setWithTtl 2 "session-1" "token" "abc" 10
                & Db.setWithTtl 3 "session-1" "theme" "dark" 20
        eqMsg "at 4" (Db.scan 4 "session-1" db) ["theme(dark)", "token(abc)", "user(ada)"]
        eqMsg "at 12" (Db.scan 12 "session-1" db) ["theme(dark)", "user(ada)"]
        eqMsg "prefix t at 13" (Db.scanPrefix 13 "session-1" "t" db) ["theme(dark)"]
        eqMsg "prefix t at 23" (Db.scanPrefix 23 "session-1" "t" db) []
    , test "L3 delete of an expired field is false" $ do
        let db =
              Db.empty
                & Db.setWithTtl 1 "session-1" "token" "abc" 3
                & Db.setWithTtl 2 "session-1" "nonce" "xyz" 10
            (expired, db') = Db.delete 4 "session-1" "token" db
            (live, db'') = Db.delete 5 "session-1" "nonce" db'
        eqMsg "expired" expired False
        eqMsg "live" live True
        eqMsg "after delete" (Db.get 6 "session-1" "nonce" db'') Nothing
    , test "L3 set removes the TTL" $ do
        let db =
              Db.empty
                & Db.setWithTtl 1 "session-1" "token" "abc" 5
                & Db.set 2 "session-1" "token" "def"
        eq (Db.get 100 "session-1" "token" db) (Just "def")
    , test "L3 setWithTtl replaces the value and the TTL" $ do
        let db =
              Db.empty
                & Db.set 1 "session-1" "token" "abc"
                & Db.setWithTtl 2 "session-1" "token" "def" 10
            db' =
              db
                & Db.setWithTtl 20 "session-1" "token" "ghi" 5
                & Db.setWithTtl 23 "session-1" "token" "jkl" 5
        eqMsg "at 11" (Db.get 11 "session-1" "token" db) (Just "def")
        eqMsg "at 12" (Db.get 12 "session-1" "token" db) Nothing
        eqMsg "at 26" (Db.get 26 "session-1" "token" db') (Just "jkl")
        eqMsg "at 28" (Db.get 28 "session-1" "token" db') Nothing
    , test "L3 an expired field can be set again" $ do
        let db = Db.empty & Db.setWithTtl 1 "session-1" "token" "abc" 2
            db' = db & Db.set 4 "session-1" "token" "def"
        eqMsg "expired" (Db.get 3 "session-1" "token" db) Nothing
        eqMsg "set again" (Db.get 5 "session-1" "token" db') (Just "def")
        eq (Db.scan 6 "session-1" db') ["token(def)"]
    , test "L4 backup counts records with a live field" $ do
        let (atOne, db) = Db.backup 1 Db.empty
            db' =
              db
                & Db.set 2 "user-1" "name" "ada"
                & Db.set 3 "user-2" "name" "grace"
                & Db.setWithTtl 4 "user-3" "token" "abc" 5
                & del 5 "user-2" "name"
            (atSix, db'') = Db.backup 6 db'
            (atNine, _) = Db.backup 9 db''
        eqMsg "empty database" atOne 0
        eqMsg "user-1 and user-3" atSix 2
        eqMsg "user-3 has expired" atNine 1
    , test "L4 restore brings back the snapshot" $ do
        let db =
              Db.empty
                & Db.set 1 "user-1" "name" "ada"
                & Db.set 2 "user-1" "city" "london"
                & save 3
                & Db.set 4 "user-1" "name" "grace"
                & del 5 "user-1" "city"
                & Db.set 6 "user-2" "name" "linus"
                & Db.restore 7 3
        eqMsg "user-1" (Db.scan 8 "user-1" db) ["city(london)", "name(ada)"]
        eqMsg "user-2 did not exist yet" (Db.get 9 "user-2" "name" db) Nothing
    , test "L4 restore picks the latest backup at or before the given time" $ do
        let db =
              Db.empty
                & Db.set 1 "cart-1" "item" "pizza"
                & save 2
                & Db.set 3 "cart-1" "item" "noodles"
                & save 4
                & Db.set 5 "cart-1" "item" "soup"
            db6 = Db.restore 6 3 db
            db8 = Db.restore 8 4 db6
            db10 = Db.restore 10 2 db8
            db12 = Db.restore 12 11 db10
        eqMsg "restore 6 3" (Db.get 7 "cart-1" "item" db6) (Just "pizza")
        eqMsg "restore 8 4" (Db.get 9 "cart-1" "item" db8) (Just "noodles")
        eqMsg "restore 10 2" (Db.get 11 "cart-1" "item" db10) (Just "pizza")
        eqMsg "restore 12 11" (Db.get 13 "cart-1" "item" db12) (Just "noodles")
    , test "L4 restore keeps the remaining TTL" $ do
        let db = Db.empty & Db.setWithTtl 10 "session-1" "token" "abc" 20
            (count, db') = Db.backup 15 db
            restored = Db.restore 40 15 db'
        eqMsg "backup" count 1
        eqMsg "expired before the restore" (Db.get 35 "session-1" "token" db') Nothing
        eqMsg "at 54" (Db.get 54 "session-1" "token" restored) (Just "abc")
        eqMsg "at 55" (Db.get 55 "session-1" "token" restored) Nothing
    , test "L4 restore leaves out fields that had expired at backup time" $ do
        let db =
              Db.empty
                & Db.setWithTtl 1 "session-1" "token" "abc" 2
                & Db.set 2 "session-1" "user" "ada"
            (count, db') = Db.backup 5 db
            restored = Db.restore 6 5 db'
        eqMsg "backup" count 1
        eqMsg "expired token" (Db.get 7 "session-1" "token" restored) Nothing
        eqMsg "scan" (Db.scan 8 "session-1" restored) ["user(ada)"]
        eqMsg "no TTL after restore" (Db.get 1000 "session-1" "user" restored) (Just "ada")
    , test "L4 later writes don't change a backup" $ do
        let db =
              Db.empty
                & Db.set 1 "cart-1" "item" "pizza"
                & save 2
                & Db.set 3 "cart-1" "item" "noodles"
                & Db.restore 4 2
                & Db.set 5 "cart-1" "item" "soup"
                & Db.set 6 "cart-1" "drink" "tea"
                & Db.restore 7 2
        eq (Db.scan 8 "cart-1" db) ["item(pizza)"]
    , test "L4 each restore counts the TTL from its own time" $ do
        let db = Db.empty & Db.setWithTtl 1 "session-1" "token" "abc" 10 & save 4
            first = Db.restore 20 4 db
            second = Db.restore 50 4 first
        eqMsg "first restore at 26" (Db.get 26 "session-1" "token" first) (Just "abc")
        eqMsg "first restore at 27" (Db.get 27 "session-1" "token" first) Nothing
        eqMsg "second restore at 56" (Db.get 56 "session-1" "token" second) (Just "abc")
        eqMsg "second restore at 57" (Db.get 57 "session-1" "token" second) Nothing
    , test "L4 100,000 mixed operations within 2 seconds" $
        within 2000 "100,000 operations" $
          eqMsg "hits, deleted, scanned rows, characters, backed up records" workload (2546, 1250, 72238, 776372, 19722)
    ]
