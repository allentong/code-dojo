use std::collections::BTreeMap;

#[derive(Default)]
struct TrieNode {
    children: BTreeMap<u8, TrieNode>,
    /// The score of the stored word that ends here, if there is one.
    score: Option<i32>,
    /// How many stored words are in this subtree, this node included.
    count: usize,
}

/// Stores scored words and suggests the best completions for a prefix.
pub struct Autocomplete {
    root: TrieNode,
}

impl Autocomplete {
    pub fn new() -> Self {
        Autocomplete { root: TrieNode::default() }
    }

    pub fn add(&mut self, word: &str, score: i32) {
        let is_new = self.find(word).is_none_or(|node| node.score.is_none());
        let mut node = &mut self.root;
        for &b in word.as_bytes() {
            if is_new {
                node.count += 1;
            }
            node = node.children.entry(b).or_default();
        }
        if is_new {
            node.count += 1;
        }
        node.score = Some(score);
    }

    pub fn remove(&mut self, word: &str) -> bool {
        remove_from(&mut self.root, word.as_bytes())
    }

    pub fn count_prefix(&self, prefix: &str) -> usize {
        self.find(prefix).map_or(0, |node| node.count)
    }

    pub fn complete(&self, prefix: &str, k: usize) -> Vec<String> {
        let Some(start) = self.find(prefix) else { return Vec::new() };
        let mut found = Vec::new();
        collect(start, &mut prefix.as_bytes().to_vec(), &mut found);
        found.sort_by(|(word_a, score_a), (word_b, score_b)| score_b.cmp(score_a).then(word_a.cmp(word_b)));
        found.into_iter().take(k).map(|(word, _)| word).collect()
    }

    fn find(&self, prefix: &str) -> Option<&TrieNode> {
        let mut node = &self.root;
        for b in prefix.bytes() {
            node = node.children.get(&b)?;
        }
        Some(node)
    }
}

/// Removes `word` below `node` and prunes branches left empty. Counts change
/// only if the word was stored.
fn remove_from(node: &mut TrieNode, word: &[u8]) -> bool {
    let removed = match word.split_first() {
        None => node.score.take().is_some(),
        Some((b, rest)) => match node.children.get_mut(b) {
            None => false,
            Some(child) => {
                let removed = remove_from(child, rest);
                if child.count == 0 {
                    node.children.remove(b);
                }
                removed
            }
        },
    };
    if removed {
        node.count -= 1;
    }
    removed
}

/// Pushes (word, score) for every stored word under `node`. `word` holds the
/// letters on the path to `node`.
fn collect(node: &TrieNode, word: &mut Vec<u8>, found: &mut Vec<(String, i32)>) {
    if let Some(score) = node.score {
        found.push((String::from_utf8(word.clone()).expect("words are ASCII"), score));
    }
    for (&b, child) in &node.children {
        word.push(b);
        collect(child, word, found);
        word.pop();
    }
}
