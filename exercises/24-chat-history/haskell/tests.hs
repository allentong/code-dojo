{-# LANGUAGE BangPatterns #-}

module Main (main) where

import Control.Exception (evaluate)
import Data.List (foldl')
import Dojo
import Solution (Cursor (..), Message (..))
import qualified Solution as Chat

ids :: [Message] -> [Int]
ids = map msgId

-- | Posts and ignores the new id.
post_ :: String -> String -> String -> Chat.ChatStore -> Chat.ChatStore
post_ ch who body = snd . Chat.post ch who body

-- | Removes and ignores the result.
remove_ :: Int -> String -> Chat.ChatStore -> Chat.ChatStore
remove_ i who = snd . Chat.remove i who

-- | Applies the steps in order, starting from an empty store.
build :: [Chat.ChatStore -> Chat.ChatStore] -> Chat.ChatStore
build = foldl' (\store step -> step store) Chat.empty

-- | Messages 1..n in one channel, odd ids by ada and even ids by grace.
seeded :: Int -> Chat.ChatStore
seeded n = build [post_ "general" (if odd i then "ada" else "grace") ("message " ++ show i) | i <- [1 .. n]]

-- | general holds 1, 3, 9 (5 and 7 were removed); random holds 2, 4, 6, 8, 10.
twoChannels :: Chat.ChatStore
twoChannels =
  build $
    [post_ (if odd i then "general" else "random") "ada" ("m" ++ show i) | i <- [1 .. 10 :: Int]]
      ++ [remove_ 7 "ada", remove_ 5 "ada"]

-- | Six messages across general and random, for the read-state tests.
readState :: Chat.ChatStore
readState =
  build
    [ post_ "general" "ada" "morning" -- 1
    , post_ "general" "grace" "hi @ada" -- 2
    , post_ "random" "linus" "lunch?" -- 3
    , post_ "general" "linus" "standup in 5" -- 4
    , post_ "general" "ada" "on my way" -- 5
    , post_ "random" "grace" "@ada noodles or pizza?" -- 6
    ]

-- | 10,000 history calls with seeded cursors: (messages returned, sum of their ids).
pages :: Chat.ChatStore -> (Int, Int)
pages store = go 0 1 0 0
  where
    go :: Int -> Int -> Int -> Int -> (Int, Int)
    go !i !state !count !total
      | i == 10000 = (count, total)
      | otherwise = go (i + 1) state' (count + length page) (total + sum (ids page))
      where
        state' = state * 48271 `mod` 2147483647
        cursorId = state' `mod` 100000 + 1
        cursor = if even i then Before cursorId else After cursorId
        page = Chat.history "general" 25 cursor store

main :: IO ()
main =
  runTests
    [ -- Level 1
      test "L1 post hands out ids from one global counter" $ do
        let (a, s1) = Chat.post "general" "ada" "hi" Chat.empty
            (b, s2) = Chat.post "random" "grace" "lunch?" s1
            (c, _) = Chat.post "general" "linus" "hey" s2
        eq [a, b, c] [1, 2, 3]
    , test "L1 get returns the stored message" $ do
        let s = build [post_ "general" "ada" "hi", post_ "random" "grace" "lunch?"]
        eq (Chat.get 1 s) (Just (Message 1 "general" "ada" "hi" False))
        eq (Chat.get 2 s) (Just (Message 2 "random" "grace" "lunch?" False))
        eq (Chat.get 3 s) Nothing
    , test "L1 the author can edit a message" $ do
        let (first, s1) = Chat.edit 1 "ada" "hi all" (build [post_ "general" "ada" "hi"])
            (second, s2) = Chat.edit 1 "ada" "hi everyone" s1
        eqMsg "first edit" first True
        eq (Chat.get 1 s1) (Just (Message 1 "general" "ada" "hi all" True))
        eqMsg "second edit" second True
        eq (text <$> Chat.get 1 s2) (Just "hi everyone")
    , test "L1 only the author can edit or remove" $ do
        let s = build [post_ "general" "ada" "hi"]
            (edited', s1) = Chat.edit 1 "grace" "hacked" s
            (removed, s2) = Chat.remove 1 "grace" s1
        eqMsg "edit by grace" edited' False
        eqMsg "remove by grace" removed False
        eq (Chat.get 1 s2) (Just (Message 1 "general" "ada" "hi" False))
    , test "L1 a removed message is gone" $ do
        let s = build [post_ "general" "ada" "hi", post_ "general" "ada" "typo"]
            (first, s1) = Chat.remove 2 "ada" s
            (editAfter, s2) = Chat.edit 2 "ada" "fixed" s1
            (second, s3) = Chat.remove 2 "ada" s2
        eqMsg "first remove" first True
        eqMsg "get after remove" (Chat.get 2 s1) Nothing
        eqMsg "edit after remove" editAfter False
        eqMsg "second remove" second False
        eqMsg "the other message" (text <$> Chat.get 1 s3) (Just "hi")
    , test "L1 unknown ids are rejected" $ do
        let s = build [post_ "general" "ada" "hi"]
        eqMsg "get on an empty store" (Chat.get 1 Chat.empty) Nothing
        eqMsg "get 0" (Chat.get 0 s) Nothing
        eqMsg "edit 42" (fst (Chat.edit 42 "ada" "x" s)) False
        eqMsg "remove 42" (fst (Chat.remove 42 "ada" s)) False
    , test "L1 ids are not reused after a remove" $ do
        let s = build [post_ "general" "ada" "one", remove_ 1 "ada"]
        eq (fst (Chat.post "general" "ada" "two" s)) 2
    , -- Level 2
      test "L2 without a cursor: the newest messages, newest first" $ do
        let s = seeded 5
        eq (ids (Chat.history "general" 3 Latest s)) [5, 4, 3]
        eq (ids (Chat.history "general" 10 Latest s)) [5, 4, 3, 2, 1]
        eqMsg "unknown channel" (ids (Chat.history "nowhere" 10 Latest s)) []
    , test "L2 before: the page just older than the cursor" $ do
        let s = seeded 10
        eqMsg "before 7" (ids (Chat.history "general" 3 (Before 7) s)) [6, 5, 4]
        eqMsg "before 3" (ids (Chat.history "general" 3 (Before 3) s)) [2, 1]
        eqMsg "before 1" (ids (Chat.history "general" 3 (Before 1) s)) []
        eqMsg "before 1000" (ids (Chat.history "general" 3 (Before 1000) s)) [10, 9, 8]
    , test "L2 after: the page just newer than the cursor, still newest first" $ do
        let s = seeded 10
        eqMsg "after 0" (ids (Chat.history "general" 3 (After 0) s)) [3, 2, 1]
        eqMsg "after 4" (ids (Chat.history "general" 3 (After 4) s)) [7, 6, 5]
        eqMsg "after 8" (ids (Chat.history "general" 5 (After 8) s)) [10, 9]
        eqMsg "after 10" (ids (Chat.history "general" 3 (After 10) s)) []
    , test "L2 limit is clamped to 1..100" $ do
        let s = seeded 150
            page = ids (Chat.history "general" 250 Latest s)
        eqMsg "limit 0" (ids (Chat.history "general" 0 Latest s)) [150]
        eqMsg "limit -5" (ids (Chat.history "general" (-5) Latest s)) [150]
        eqMsg "limit 0 after 20" (ids (Chat.history "general" 0 (After 20) s)) [21]
        eqMsg "limit 250: page size" (length page) 100
        eqMsg "limit 250: first and last id" (head page, last page) (150, 51)
    , test "L2 channels are separate and removed messages don't count" $ do
        let s = twoChannels
        eqMsg "general, newest 2" (ids (Chat.history "general" 2 Latest s)) [9, 3]
        eqMsg "general, all" (ids (Chat.history "general" 10 Latest s)) [9, 3, 1]
        eqMsg "general, after 1" (ids (Chat.history "general" 2 (After 1) s)) [9, 3]
        eqMsg "random, before 8" (ids (Chat.history "random" 10 (Before 8) s)) [6, 4, 2]
    , test "L2 a cursor can be a removed id or another channel's id" $ do
        let s = twoChannels
        eqMsg "general, before removed 7" (ids (Chat.history "general" 2 (Before 7) s)) [3, 1]
        eqMsg "general, after random's 4" (ids (Chat.history "general" 2 (After 4) s)) [9]
        eqMsg "random, after 5" (ids (Chat.history "random" 2 (After 5) s)) [8, 6]
    , test "L2 history shows the current text and the edited flag" $ do
        let s = build [post_ "general" "ada" "hi", post_ "general" "grace" "helo", snd . Chat.edit 2 "grace" "hello"]
        eq
          (Chat.history "general" 10 Latest s)
          [Message 2 "general" "grace" "hello" True, Message 1 "general" "ada" "hi" False]
    , test "L2 10,000 pages over 100,000 messages" $ do
        store <- evaluate (foldl' (\s i -> remove_ i "grace" s) (seeded 100000) [10, 20 .. 100000])
        within 1000 "10,000 history calls" $
          eq (pages store) (249993, 12542454813)
    , -- Level 3
      test "L3 unread counts messages by others" $ do
        eqMsg "ada in general" (Chat.unreadCount "ada" "general" readState) 2
        eqMsg "grace in general" (Chat.unreadCount "grace" "general" readState) 3
        eqMsg "linus in general" (Chat.unreadCount "linus" "general" readState) 3
        eqMsg "ada in random" (Chat.unreadCount "ada" "random" readState) 2
        eqMsg "unknown channel" (Chat.unreadCount "ada" "nowhere" readState) 0
    , test "L3 markRead never moves backwards" $ do
        let s1 = Chat.markRead "grace" "general" 4 readState
            s2 = Chat.markRead "grace" "general" 2 s1
            s3 = Chat.markRead "grace" "general" 5 s2
            s4 = post_ "general" "linus" "one more" s3
        eqMsg "after reading up to 4" (Chat.unreadCount "grace" "general" s1) 1
        eqMsg "after marking an older id" (Chat.unreadCount "grace" "general" s2) 1
        eqMsg "after reading up to 5" (Chat.unreadCount "grace" "general" s3) 0
        eqMsg "after a new message" (Chat.unreadCount "grace" "general" s4) 1
    , test "L3 read state is per user and per channel" $ do
        let s1 = Chat.markRead "ada" "general" 5 readState
            s2 = remove_ 4 "linus" s1
        eqMsg "ada in general" (Chat.unreadCount "ada" "general" s1) 0
        eqMsg "ada in random" (Chat.unreadCount "ada" "random" s1) 2
        eqMsg "linus in general" (Chat.unreadCount "linus" "general" s1) 3
        eqMsg "grace after linus removes 4" (Chat.unreadCount "grace" "general" s2) 2
    , test "L3 mentions match @user as a whole token" $ do
        let texts =
              [ "@ada hi" -- 1
              , "hey @adam" -- 2
              , "@ada_b?" -- 3
              , "ping @ada!" -- 4
              , "@ada2" -- 5
              , "cc @grace and @ada" -- 6
              , "@adam, then @ada." -- 7
              , "ada without the at" -- 8
              , "@ADA" -- 9
              ]
            s = build [post_ "general" "grace" body | body <- texts]
        eqMsg "ada" (Chat.mentions "ada" "general" s) [7, 6, 4, 1]
        eqMsg "adam" (Chat.mentions "adam" "general" s) [7, 2]
        eqMsg "grace wrote them all" (Chat.mentions "grace" "general" s) []
        eqMsg "ada in random" (Chat.mentions "ada" "random" s) []
    , test "L3 mentions skip read, removed and own messages" $ do
        let s0 =
              build
                [ post_ "general" "grace" "@ada can you review?" -- 1
                , post_ "general" "ada" "@ada note to self" -- 2
                , post_ "general" "linus" "@ada ship it" -- 3
                , post_ "general" "grace" "thanks" -- 4
                , post_ "general" "linus" "@ada one more thing" -- 5
                ]
            s1 = Chat.markRead "ada" "general" 1 s0
            s2 = remove_ 5 "linus" s1
            s3 = snd (Chat.edit 4 "grace" "thanks @ada" s2)
        eqMsg "at first" (Chat.mentions "ada" "general" s0) [5, 3, 1]
        eqMsg "after reading up to 1" (Chat.mentions "ada" "general" s1) [5, 3]
        eqMsg "after linus removes 5" (Chat.mentions "ada" "general" s2) [3]
        eqMsg "after grace edits 4" (Chat.mentions "ada" "general" s3) [4, 3]
        eqMsg "unread count" (Chat.unreadCount "ada" "general" s3) 2
    ]
