/// Stores scored words and suggests the best completions for a prefix.
pub struct Autocomplete {
    // TODO: replace this field
    _todo: (),
}

impl Autocomplete {
    /// Creates an empty autocomplete.
    pub fn new() -> Self {
        todo!("implement new")
    }

    /// Stores `word` (lowercase a to z, non-empty). Adding a stored word replaces its score.
    pub fn add(&mut self, word: &str, score: i32) {
        todo!("implement add")
    }

    /// Deletes `word`. Returns false if it isn't stored.
    pub fn remove(&mut self, word: &str) -> bool {
        todo!("implement remove")
    }

    /// How many stored words start with `prefix`. The empty prefix counts every word.
    pub fn count_prefix(&self, prefix: &str) -> usize {
        todo!("implement count_prefix")
    }

    /// Up to `k` stored words starting with `prefix`: highest score first, ties alphabetical.
    pub fn complete(&self, prefix: &str, k: usize) -> Vec<String> {
        todo!("implement complete")
    }
}
