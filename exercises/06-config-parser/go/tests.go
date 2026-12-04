package main

import (
	"errors"
	"fmt"
)

func main() {
	// parse expects success and returns the map.
	parse := func(text string) map[string]string {
		config, err := ParseConfig(text)
		Check(err == nil, "expected no error, got %v", err)
		return config
	}
	// parseErr expects failure: a nil map and a *ParseError.
	parseErr := func(text string) ParseError {
		config, err := ParseConfig(text)
		Check(config == nil, "expected a nil map on error, got %v", config)
		var pe *ParseError
		Check(errors.As(err, &pe), "expected a *ParseError, got %#v", err)
		return *pe
	}

	Test("empty input gives an empty map", func() { Equal(parse(""), map[string]string{}) })
	Test("one pair per line", func() { Equal(parse("a=1\nb=2"), map[string]string{"a": "1", "b": "2"}) })
	Test("keys and values are trimmed", func() {
		Equal(parse("  host =  example.com  "), map[string]string{"host": "example.com"})
	})
	Test("comments and blank lines are skipped", func() {
		Equal(parse("# c\n\n   # indented\nx = 1\n"), map[string]string{"x": "1"})
	})
	Test("the value keeps later '=' signs", func() {
		Equal(parse("url = http://x.test/?a=b"), map[string]string{"url": "http://x.test/?a=b"})
	})
	Test("the value can be empty", func() { Equal(parse("empty ="), map[string]string{"empty": ""}) })
	Test("windows line endings", func() { Equal(parse("a=1\r\nb=2\r\n"), map[string]string{"a": "1", "b": "2"}) })
	Test("missing '=' reports its line", func() {
		Equal(parseErr("a=1\n\njust text"), ParseError{Line: 3, Kind: MissingEquals})
	})
	Test("empty key reports its line", func() { Equal(parseErr("a=1\n = 2"), ParseError{Line: 2, Kind: EmptyKey}) })
	Test("duplicate key reports its line and the key", func() {
		Equal(parseErr("port=1\nhost=x\nport=2"), ParseError{Line: 3, Kind: DuplicateKey, Key: "port"})
	})
	Test("the first error wins", func() {
		Equal(parseErr("oops\n=1\na=1\na=2"), ParseError{Line: 1, Kind: MissingEquals})
	})
	Test("error messages", func() {
		message := func(text string) string {
			_, err := ParseConfig(text)
			Check(err != nil, "expected an error for %q", text)
			return err.Error()
		}
		Equal(message("a=1\n\njust text"), "line 3: missing '='")
		Equal(message("a=1\n = 2"), "line 2: empty key")
		Equal(message("a=1\nb=2\n\n\nb=3"), "line 5: duplicate key 'b'")
		Equal((&ParseError{Line: 5, Kind: DuplicateKey, Key: "port"}).Error(), "line 5: duplicate key 'port'")
	})
	Test("errors.As finds the ParseError through a wrapped error", func() {
		_, err := ParseConfig("a=1\na=2")
		wrapped := fmt.Errorf("loading app.conf: %w", err)
		var pe *ParseError
		Check(errors.As(wrapped, &pe), "errors.As did not find a *ParseError in %#v", wrapped)
		Equal(*pe, ParseError{Line: 2, Kind: DuplicateKey, Key: "a"})
		Equal(wrapped.Error(), "loading app.conf: line 2: duplicate key 'a'")
	})
	Test("success returns a nil error, not a nil *ParseError", func() {
		// A nil *ParseError stored in an error interface is not equal to nil.
		_, err := ParseConfig("a=1")
		Check(err == nil, "expected err == nil, got %#v", err)
	})
	RunTests()
}
