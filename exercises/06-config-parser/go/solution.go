package main

import (
	"fmt"
	"strings"
)

// ErrorKind says what is wrong with a line.
type ErrorKind int

const (
	MissingEquals ErrorKind = iota + 1
	EmptyKey
	DuplicateKey
)

// ParseError describes the first problem in the input. Key is set only for DuplicateKey.
type ParseError struct {
	Line int
	Kind ErrorKind
	Key  string
}

func (e *ParseError) Error() string {
	switch e.Kind {
	case MissingEquals:
		return fmt.Sprintf("line %d: missing '='", e.Line)
	case EmptyKey:
		return fmt.Sprintf("line %d: empty key", e.Line)
	case DuplicateKey:
		return fmt.Sprintf("line %d: duplicate key '%s'", e.Line, e.Key)
	default:
		return fmt.Sprintf("line %d: unknown error kind %d", e.Line, e.Kind)
	}
}

func ParseConfig(text string) (map[string]string, error) {
	config := make(map[string]string)
	for i, line := range strings.Split(text, "\n") {
		lineNo := i + 1
		line = strings.TrimSpace(line)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		key, value, found := strings.Cut(line, "=")
		if !found {
			return nil, &ParseError{Line: lineNo, Kind: MissingEquals}
		}
		key, value = strings.TrimSpace(key), strings.TrimSpace(value)
		if key == "" {
			return nil, &ParseError{Line: lineNo, Kind: EmptyKey}
		}
		if _, seen := config[key]; seen {
			return nil, &ParseError{Line: lineNo, Kind: DuplicateKey, Key: key}
		}
		config[key] = value
	}
	return config, nil
}
