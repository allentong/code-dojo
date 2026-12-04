/// The Levenshtein distance between `a` and `b`: the fewest single-character
/// inserts, deletes and substitutions that turn `a` into `b`.
pub fn edit_distance(a: &str, b: &str) -> usize {
    todo!("implement edit_distance")
}

/// A line diff of `a` and `b`. Each output line is "  " (kept), "- " (only in
/// `a`) or "+ " (only in `b`) followed by the line. The README gives the exact walk.
pub fn diff_lines(a: &[&str], b: &[&str]) -> Vec<String> {
    todo!("implement diff_lines")
}
