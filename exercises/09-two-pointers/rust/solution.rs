use std::cmp::Ordering;

pub fn reconcile(a: &[i32], b: &[i32]) -> (Vec<i32>, Vec<i32>) {
    let (mut only_in_a, mut only_in_b) = (Vec::new(), Vec::new());
    let (mut i, mut j) = (0, 0);
    while i < a.len() && j < b.len() {
        match a[i].cmp(&b[j]) {
            Ordering::Equal => {
                i += 1;
                j += 1;
            }
            // b has passed a[i] without seeing it, so b doesn't have it.
            Ordering::Less => {
                only_in_a.push(a[i]);
                i += 1;
            }
            Ordering::Greater => {
                only_in_b.push(b[j]);
                j += 1;
            }
        }
    }
    // At most one list has anything left, and none of it has a match.
    only_in_a.extend_from_slice(&a[i..]);
    only_in_b.extend_from_slice(&b[j..]);
    (only_in_a, only_in_b)
}

pub fn count_pairs_at_most(amounts: &[i64], limit: i64) -> i64 {
    let mut count = 0;
    let (mut lo, mut hi) = (0, amounts.len().saturating_sub(1));
    while lo < hi {
        if amounts[lo] + amounts[hi] <= limit {
            // amounts[lo] also fits with every index between lo and hi.
            count += (hi - lo) as i64;
            lo += 1;
        } else {
            // amounts[hi] is too big even for the smallest amount left.
            hi -= 1;
        }
    }
    count
}
