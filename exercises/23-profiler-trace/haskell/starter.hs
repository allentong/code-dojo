module Solution (Sample (..), Event (..), toEvents, folded, hottest) where

-- | One profiler sample: the call stack at a timestamp, outermost frame first.
data Sample = Sample {sampleTs :: Int, sampleStack :: [String]}
  deriving (Show, Eq)

-- | A function frame starting or ending at a timestamp.
data Event = Start Int String | End Int String
  deriving (Show, Eq)

-- | Level 1: start and end events from consecutive stacks.
toEvents :: [Sample] -> [Event]
toEvents = error "TODO: implement toEvents"

-- | Level 2: "main;a;b 3" lines, one per distinct non-empty stack, sorted by
-- stack text.
folded :: [Sample] -> [String]
folded = error "TODO: implement folded"

-- | Level 3: "name total" lines by self time, largest first, ties by name, at
-- most k of them.
hottest :: [Sample] -> Int -> [String]
hottest = error "TODO: implement hottest"
