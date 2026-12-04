use std::hash::Hash;
use std::marker::PhantomData;

/// A fixed-capacity cache that evicts the least recently used entry.
pub struct LruCache<K, V> {
    // TODO: replace these fields
    capacity: usize,
    _todo: PhantomData<(K, V)>,
}

impl<K: Hash + Eq + Clone, V> LruCache<K, V> {
    /// Creates an empty cache that holds at most `capacity` entries (at least 1).
    pub fn new(capacity: usize) -> Self {
        todo!("implement new")
    }

    /// Returns the value for `key` and marks the key as most recently used.
    pub fn get(&mut self, key: &K) -> Option<&V> {
        todo!("implement get")
    }

    /// Inserts or updates `key` and marks it as most recently used. If the
    /// cache then holds more than `capacity` entries, evicts the least
    /// recently used one.
    pub fn put(&mut self, key: K, value: V) {
        todo!("implement put")
    }

    /// Returns the number of entries in the cache.
    pub fn len(&self) -> usize {
        todo!("implement len")
    }
}
