module Solution (ConfigError (..), parseConfig, renderError) where

import qualified Data.Map.Strict as Map

-- | The first problem in the input. The Int is the 1-based line number.
data ConfigError
  = MissingEquals Int
  | EmptyKey Int
  | DuplicateKey Int String
  deriving (Eq, Show)

-- | Parses "key = value" lines into a map, or returns the first error.
parseConfig :: String -> Either ConfigError (Map.Map String String)
parseConfig = error "TODO: implement parseConfig"

-- | The error as a message such as "line 3: missing '='".
renderError :: ConfigError -> String
renderError = error "TODO: implement renderError"
