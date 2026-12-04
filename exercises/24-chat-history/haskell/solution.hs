module Solution
  ( Message (..)
  , Cursor (..)
  , ChatStore
  , empty
  , post
  , edit
  , remove
  , get
  , history
  , markRead
  , unreadCount
  , mentions
  ) where

import Data.Char (isAsciiLower, isAsciiUpper, isDigit)
import Data.IntMap.Strict (IntMap)
import qualified Data.IntMap.Strict as IntMap
import Data.IntSet (IntSet)
import qualified Data.IntSet as IntSet
import Data.List (isPrefixOf, tails)
import Data.Map.Strict (Map)
import qualified Data.Map.Strict as Map

data Message = Message
  { msgId :: !Int
  , channel :: !String
  , author :: !String
  , text :: !String
  , edited :: !Bool
  }
  deriving (Eq, Show)

-- | Which page 'history' returns.
data Cursor
  = Latest -- ^ the newest messages
  | Before !Int -- ^ the newest messages with an id below this one
  | After !Int -- ^ the oldest messages with an id above this one
  deriving (Eq, Show)

data ChatStore = ChatStore
  { nextId :: !Int
  , messages :: !(IntMap Message) -- live messages by id
  , channels :: !(Map String IntSet) -- live ids per channel
  , lastRead :: !(Map (String, String) Int) -- (user, channel) -> highest id read
  }

empty :: ChatStore
empty = ChatStore {nextId = 1, messages = IntMap.empty, channels = Map.empty, lastRead = Map.empty}

-- Level 1

post :: String -> String -> String -> ChatStore -> (Int, ChatStore)
post ch who body store =
  ( i
  , store
      { nextId = i + 1
      , messages = IntMap.insert i (Message i ch who body False) (messages store)
      , channels = Map.insertWith IntSet.union ch (IntSet.singleton i) (channels store)
      }
  )
  where
    i = nextId store

edit :: Int -> String -> String -> ChatStore -> (Bool, ChatStore)
edit i who body store = case ownedBy who i store of
  Nothing -> (False, store)
  Just m -> (True, store {messages = IntMap.insert i m {text = body, edited = True} (messages store)})

remove :: Int -> String -> ChatStore -> (Bool, ChatStore)
remove i who store = case ownedBy who i store of
  Nothing -> (False, store)
  Just m ->
    ( True
    , store
        { messages = IntMap.delete i (messages store)
        , channels = Map.adjust (IntSet.delete i) (channel m) (channels store)
        }
    )

get :: Int -> ChatStore -> Maybe Message
get i = IntMap.lookup i . messages

-- | The live message with this id, if `who` wrote it.
ownedBy :: String -> Int -> ChatStore -> Maybe Message
ownedBy who i store = case get i store of
  Just m | author m == who -> Just m
  _ -> Nothing

-- Level 2

history :: String -> Int -> Cursor -> ChatStore -> [Message]
history ch limit cursor store = map (messages store IntMap.!) page
  where
    size = max 1 (min 100 limit)
    ids = channelIds ch store
    -- toDescList and toAscList are lazy, so take stops after `size` ids.
    page = case cursor of
      Latest -> take size (IntSet.toDescList ids)
      Before b -> take size (IntSet.toDescList (fst (IntSet.split b ids)))
      After a -> reverse (take size (IntSet.toAscList (snd (IntSet.split a ids))))

channelIds :: String -> ChatStore -> IntSet
channelIds ch = Map.findWithDefault IntSet.empty ch . channels

-- Level 3

markRead :: String -> String -> Int -> ChatStore -> ChatStore
markRead user ch i store = store {lastRead = Map.insertWith max (user, ch) i (lastRead store)}

unreadCount :: String -> String -> ChatStore -> Int
unreadCount user ch = length . unread user ch

mentions :: String -> String -> ChatStore -> [Int]
mentions user ch = map msgId . filter (mentionsUser user . text) . unread user ch

-- | Live messages by others above the user's last read id, newest first.
unread :: String -> String -> ChatStore -> [Message]
unread user ch store = filter ((/= user) . author) (map (messages store IntMap.!) newer)
  where
    lastId = Map.findWithDefault 0 (user, ch) (lastRead store)
    newer = IntSet.toDescList (snd (IntSet.split lastId (channelIds ch store)))

-- | True if the text has "@user" followed by the end or a character that can't continue a name.
mentionsUser :: String -> String -> Bool
mentionsUser user body = any endsName [drop (length tag) rest | rest <- tails body, tag `isPrefixOf` rest]
  where
    tag = '@' : user
    endsName [] = True
    endsName (c : _) = not (isAsciiLower c || isAsciiUpper c || isDigit c || c == '_')
