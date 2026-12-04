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

-- | Every channel's messages. A pure value: functions that change it return the new store.
data ChatStore = ChatStore -- TODO: replace with your representation

-- | An empty store. Ids start at 1.
empty :: ChatStore
empty = error "TODO: implement empty"

-- Level 1

-- | @post channel author text@ stores a new message and returns its id with the new store.
post :: String -> String -> String -> ChatStore -> (Int, ChatStore)
post = error "TODO: implement post"

-- | @edit id author text@ replaces the text and marks the message edited.
-- False, with the store unchanged, if the message is missing, removed or not by @author@.
edit :: Int -> String -> String -> ChatStore -> (Bool, ChatStore)
edit = error "TODO: implement edit"

-- | @remove id author@ deletes the message. Same rules as 'edit'.
remove :: Int -> String -> ChatStore -> (Bool, ChatStore)
remove = error "TODO: implement remove"

-- | The message, or Nothing if it is missing or removed.
get :: Int -> ChatStore -> Maybe Message
get = error "TODO: implement get"

-- Level 2

-- | @history channel limit cursor@: one page of live messages, newest first.
-- The limit is clamped to 1..100.
history :: String -> Int -> Cursor -> ChatStore -> [Message]
history = error "TODO: implement history"

-- Level 3

-- | @markRead user channel id@ records that the user has read the channel up to id.
-- It never moves backwards.
markRead :: String -> String -> Int -> ChatStore -> ChatStore
markRead = error "TODO: implement markRead"

-- | @unreadCount user channel@: live messages above the user's last read id,
-- not written by the user.
unreadCount :: String -> String -> ChatStore -> Int
unreadCount = error "TODO: implement unreadCount"

-- | @mentions user channel@: ids of the user's unread messages that mention @\@user@, newest first.
mentions :: String -> String -> ChatStore -> [Int]
mentions = error "TODO: implement mentions"
