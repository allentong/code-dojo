package main

import (
	"cmp"
	"slices"
)

// trieNode holds one letter's position in the trie. count is the number of
// stored words that pass through or end at this node.
type trieNode struct {
	children [26]*trieNode
	isWord   bool
	score    int
	count    int
}

// Autocomplete stores scored words and suggests the best completions for a
// prefix.
type Autocomplete struct {
	root trieNode
}

// NewAutocomplete returns an empty Autocomplete.
func NewAutocomplete() *Autocomplete {
	return &Autocomplete{}
}

// find returns the node for prefix, or nil if no stored word starts with it.
func (a *Autocomplete) find(prefix string) *trieNode {
	node := &a.root
	for i := 0; i < len(prefix) && node != nil; i++ {
		node = node.children[prefix[i]-'a']
	}
	return node
}

// Add stores word (lowercase a to z, non-empty). Adding a stored word
// replaces its score.
func (a *Autocomplete) Add(word string, score int) {
	end := a.find(word)
	isNew := end == nil || !end.isWord
	node := &a.root
	if isNew {
		node.count++
	}
	for i := 0; i < len(word); i++ {
		c := word[i] - 'a'
		if node.children[c] == nil {
			node.children[c] = &trieNode{}
		}
		node = node.children[c]
		if isNew {
			node.count++
		}
	}
	node.isWord = true
	node.score = score
}

// Remove deletes word. It returns false if word isn't stored.
func (a *Autocomplete) Remove(word string) bool {
	end := a.find(word)
	if end == nil || !end.isWord {
		return false
	}
	node := &a.root
	node.count--
	for i := 0; i < len(word); i++ {
		c := word[i] - 'a'
		child := node.children[c]
		child.count--
		if child.count == 0 {
			// No other word uses this branch, so drop all of it.
			node.children[c] = nil
			return true
		}
		node = child
	}
	node.isWord = false
	return true
}

// CountPrefix returns how many stored words start with prefix. The empty
// prefix counts every word.
func (a *Autocomplete) CountPrefix(prefix string) int {
	node := a.find(prefix)
	if node == nil {
		return 0
	}
	return node.count
}

type scored struct {
	word  string
	score int
}

// Complete returns up to k stored words starting with prefix: highest score
// first, ties alphabetical.
func (a *Autocomplete) Complete(prefix string, k int) []string {
	node := a.find(prefix)
	if node == nil {
		return []string{}
	}
	var found []scored
	buf := []byte(prefix)
	var collect func(n *trieNode)
	collect = func(n *trieNode) {
		if n.isWord {
			found = append(found, scored{string(buf), n.score})
		}
		for c, child := range n.children {
			if child != nil {
				buf = append(buf, byte('a'+c))
				collect(child)
				buf = buf[:len(buf)-1]
			}
		}
	}
	collect(node)
	slices.SortFunc(found, func(x, y scored) int {
		return cmp.Or(cmp.Compare(y.score, x.score), cmp.Compare(x.word, y.word))
	})
	out := make([]string, 0, min(k, len(found)))
	for _, s := range found[:min(k, len(found))] {
		out = append(out, s.word)
	}
	return out
}
