package main

// Autocomplete stores scored words and suggests the best completions for a
// prefix.
type Autocomplete struct {
	// your fields
}

// NewAutocomplete returns an empty Autocomplete.
func NewAutocomplete() *Autocomplete {
	panic("TODO: implement NewAutocomplete")
}

// Add stores word (lowercase a to z, non-empty). Adding a stored word
// replaces its score.
func (a *Autocomplete) Add(word string, score int) {
	panic("TODO: implement Add")
}

// Remove deletes word. It returns false if word isn't stored.
func (a *Autocomplete) Remove(word string) bool {
	panic("TODO: implement Remove")
}

// CountPrefix returns how many stored words start with prefix. The empty
// prefix counts every word.
func (a *Autocomplete) CountPrefix(prefix string) int {
	panic("TODO: implement CountPrefix")
}

// Complete returns up to k stored words starting with prefix: highest score
// first, ties alphabetical.
func (a *Autocomplete) Complete(prefix string, k int) []string {
	panic("TODO: implement Complete")
}
