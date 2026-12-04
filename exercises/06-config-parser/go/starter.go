package main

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

// Error formats the problem: "line 3: missing '='", "line 2: empty key" or
// "line 5: duplicate key 'port'".
func (e *ParseError) Error() string {
	panic("TODO: implement Error")
}

// ParseConfig parses "key = value" lines into a map. At the first broken line
// it returns a nil map and a *ParseError.
func ParseConfig(text string) (map[string]string, error) {
	panic("TODO: implement ParseConfig")
}
