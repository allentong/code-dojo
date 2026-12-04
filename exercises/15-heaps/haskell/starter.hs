module Solution
  ( LogEntry (..)
  , mergeStreams
  , Tracker
  , emptyTracker
  , record
  , median
  , Driver (..)
  , kClosest
  ) where

-- | One log line: when it happened (milliseconds since the epoch) and its text.
data LogEntry = LogEntry {timestampMs :: Int, message :: String}
  deriving (Eq, Show)

data Driver = Driver {driverId :: String, driverX :: Int, driverY :: Int}
  deriving (Eq, Show)

-- | Merges streams that are each sorted by timestamp into one sorted list.
-- Equal timestamps: lower stream index first, then original order.
mergeStreams :: [[LogEntry]] -> [LogEntry]
mergeStreams = error "TODO: implement mergeStreams"

-- | Latencies recorded so far, ready to report their median.
data Tracker = Tracker -- TODO: replace with your representation

-- | A tracker with nothing recorded.
emptyTracker :: Tracker
emptyTracker = error "TODO: implement emptyTracker"

-- | Records one latency in milliseconds.
record :: Int -> Tracker -> Tracker
record = error "TODO: implement record"

-- | The middle value, or the average of the two middle values when the count
-- is even. Only called after at least one record.
median :: Tracker -> Double
median = error "TODO: implement median"

-- | The ids of the k drivers nearest to (x, y), nearest first, ties by id.
-- Arguments: drivers, x, y, k.
kClosest :: [Driver] -> Int -> Int -> Int -> [String]
kClosest = error "TODO: implement kClosest"
