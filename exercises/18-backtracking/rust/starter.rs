/// Every combination of `prices` (each usable any number of times) that costs
/// exactly `budget`. Each bundle is ascending; the list is in lexicographic
/// order. Prices are distinct and positive.
pub fn bundles(prices: &[u32], budget: u32) -> Vec<Vec<u32>> {
    todo!("implement bundles")
}

/// Every ordering of the distinct `items`, in lexicographic order (compare
/// element by element).
pub fn orderings<'a>(items: &[&'a str]) -> Vec<Vec<&'a str>> {
    todo!("implement orderings")
}

/// Every way to split `text` into words from `words` (each usable any number
/// of times), as the words joined by single spaces, sorted.
pub fn split_phrase(text: &str, words: &[&str]) -> Vec<String> {
    todo!("implement split_phrase")
}
