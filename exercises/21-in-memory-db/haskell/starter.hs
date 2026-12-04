module Solution (Db, empty, set, get, delete, scan, scanPrefix, setWithTtl, backup, restore) where

-- | An in-memory database of records. Each record has a key and string
-- fields. Every function takes a timestamp first, and timestamps strictly
-- increase from call to call. Functions that change the database return the
-- new one; it comes last in the arguments so calls chain with (&) or (.).
data Db = Db -- TODO: replace with your representation

-- | An empty database.
empty :: Db
empty = error "TODO: implement empty"

-- Level 1

-- | set ts key field value: stores the value, replacing any previous one.
set :: Int -> String -> String -> String -> Db -> Db
set = error "TODO: implement set"

-- | get ts key field: the value, or Nothing if the record or field doesn't exist.
get :: Int -> String -> String -> Db -> Maybe String
get = error "TODO: implement get"

-- | delete ts key field: removes the field. True if it existed.
delete :: Int -> String -> String -> Db -> (Bool, Db)
delete = error "TODO: implement delete"

-- Level 2

-- | scan ts key: the record's fields as "field(value)", sorted by field.
-- [] for a missing record.
scan :: Int -> String -> Db -> [String]
scan = error "TODO: implement scan"

-- | scanPrefix ts key prefix: like scan, but only the fields whose name
-- starts with the prefix.
scanPrefix :: Int -> String -> String -> Db -> [String]
scanPrefix = error "TODO: implement scanPrefix"

-- Level 3

-- | setWithTtl ts key field value ttl: like set, but the field only exists
-- while ts <= t < ts + ttl.
setWithTtl :: Int -> String -> String -> String -> Int -> Db -> Db
setWithTtl = error "TODO: implement setWithTtl"

-- Level 4

-- | backup ts: saves a snapshot. Returns how many records have at least one
-- live field.
backup :: Int -> Db -> (Int, Db)
backup = error "TODO: implement backup"

-- | restore ts backupTs: replaces the records with the latest backup taken at
-- or before backupTs. Fields with a TTL get the lifetime they had left at
-- backup time, counted from ts.
restore :: Int -> Int -> Db -> Db
restore = error "TODO: implement restore"
