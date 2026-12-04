package main

// LRUCache is a fixed-capacity cache that evicts the least recently used key.
type LRUCache[K comparable, V any] struct {
	// your fields
}

// NewLRUCache returns an empty cache that holds at most capacity entries.
// capacity is at least 1.
func NewLRUCache[K comparable, V any](capacity int) *LRUCache[K, V] {
	panic("TODO: implement NewLRUCache")
}

// Get returns the value for key and whether it was present. A hit marks key
// as the most recently used.
func (c *LRUCache[K, V]) Get(key K) (V, bool) {
	panic("TODO: implement Get")
}

// Put inserts or updates key and marks it as the most recently used. If the
// cache then holds more than capacity entries, it evicts the least recently
// used one.
func (c *LRUCache[K, V]) Put(key K, value V) {
	panic("TODO: implement Put")
}

// Len returns the number of entries in the cache.
func (c *LRUCache[K, V]) Len() int {
	panic("TODO: implement Len")
}
