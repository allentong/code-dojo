pub fn bundles(prices: &[u32], budget: u32) -> Vec<Vec<u32>> {
    let mut sorted = prices.to_vec();
    sorted.sort_unstable();
    let mut results = Vec::new();
    add_bundles(&sorted, 0, budget, &mut Vec::new(), &mut results);
    results
}

/// Completes `bundle` with prices from `sorted[from..]`, so it stays ascending
/// and no combination is built twice.
fn add_bundles(sorted: &[u32], from: usize, remaining: u32, bundle: &mut Vec<u32>, results: &mut Vec<Vec<u32>>) {
    if remaining == 0 {
        results.push(bundle.clone());
        return;
    }
    for (i, &price) in sorted.iter().enumerate().skip(from) {
        if price > remaining {
            break; // every later price is larger still
        }
        bundle.push(price);
        add_bundles(sorted, i, remaining - price, bundle, results);
        bundle.pop();
    }
}

pub fn orderings<'a>(items: &[&'a str]) -> Vec<Vec<&'a str>> {
    let mut sorted = items.to_vec();
    sorted.sort_unstable();
    let mut results = Vec::new();
    let mut used = vec![false; sorted.len()];
    add_orderings(&sorted, &mut used, &mut Vec::with_capacity(sorted.len()), &mut results);
    results
}

fn add_orderings<'a>(sorted: &[&'a str], used: &mut [bool], order: &mut Vec<&'a str>, results: &mut Vec<Vec<&'a str>>) {
    if order.len() == sorted.len() {
        results.push(order.clone());
        return;
    }
    for i in 0..sorted.len() {
        if used[i] {
            continue;
        }
        used[i] = true;
        order.push(sorted[i]);
        add_orderings(sorted, used, order, results);
        order.pop();
        used[i] = false;
    }
}

pub fn split_phrase(text: &str, words: &[&str]) -> Vec<String> {
    let mut search = PhraseSearch {
        text,
        words,
        dead_end: vec![false; text.len() + 1],
        picked: Vec::new(),
        results: Vec::new(),
    };
    search.extend(0);
    search.results.sort();
    search.results
}

struct PhraseSearch<'a> {
    text: &'a str,
    words: &'a [&'a str],
    /// `dead_end[i]` is true once we know `text[i..]` can't be split. Without
    /// it, a long text with no answer is explored exponentially many times.
    dead_end: Vec<bool>,
    picked: Vec<&'a str>,
    results: Vec<String>,
}

impl<'a> PhraseSearch<'a> {
    /// Adds every split of `text[start..]` to `results`; returns whether there was one.
    fn extend(&mut self, start: usize) -> bool {
        if start == self.text.len() {
            self.results.push(self.picked.join(" "));
            return true;
        }
        if self.dead_end[start] {
            return false;
        }
        let mut found = false;
        for &word in self.words {
            if self.text[start..].starts_with(word) {
                self.picked.push(word);
                found |= self.extend(start + word.len());
                self.picked.pop();
            }
        }
        self.dead_end[start] = !found;
        found
    }
}
