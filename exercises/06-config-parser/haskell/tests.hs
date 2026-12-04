module Main (main) where

import qualified Data.Map.Strict as Map
import Dojo
import Solution

parsed :: [(String, String)] -> Either ConfigError (Map.Map String String)
parsed = Right . Map.fromList

main :: IO ()
main =
  runTests
    [ test "empty input gives an empty map" $ eq (parseConfig "") (parsed [])
    , test "one pair per line" $ eq (parseConfig "a=1\nb=2") (parsed [("a", "1"), ("b", "2")])
    , test "keys and values are trimmed" $
        eq (parseConfig "  host =  example.com  ") (parsed [("host", "example.com")])
    , test "comments and blank lines are skipped" $
        eq (parseConfig "# c\n\n   # indented\nx = 1\n") (parsed [("x", "1")])
    , test "value keeps later '=' signs" $
        eq (parseConfig "url = http://x.test/?a=b") (parsed [("url", "http://x.test/?a=b")])
    , test "empty value is allowed" $ eq (parseConfig "empty =") (parsed [("empty", "")])
    , test "windows line endings" $
        eq (parseConfig "a=1\r\nb=2\r\n") (parsed [("a", "1"), ("b", "2")])
    , test "missing '=' reports its line" $
        eq (parseConfig "a=1\n\njust text") (Left (MissingEquals 3))
    , test "empty key reports its line" $ eq (parseConfig "a=1\n = 2") (Left (EmptyKey 2))
    , test "duplicate key reports its line and key" $
        eq (parseConfig "port=1\nhost=x\nport=2") (Left (DuplicateKey 3 "port"))
    , test "first error wins" $ eq (parseConfig "oops\n=1\na=1\na=2") (Left (MissingEquals 1))
    , test "message format for each kind" $ do
        eq (renderError (MissingEquals 3)) "line 3: missing '='"
        eq (renderError (EmptyKey 2)) "line 2: empty key"
        eq (renderError (DuplicateKey 5 "port")) "line 5: duplicate key 'port'"
    , test "results compose with either and traverse" $ do
        eq (either renderError show (parseConfig "a=1\nb=2\na=3")) "line 3: duplicate key 'a'"
        eq (Map.size <$> parseConfig "a=1\nb=2") (Right 2)
        eq (map Map.size <$> traverse parseConfig ["a=1", "b=2\nc=3"]) (Right [1, 2])
        eq (traverse parseConfig ["a=1", "oops", "=2"]) (Left (MissingEquals 1))
    ]
