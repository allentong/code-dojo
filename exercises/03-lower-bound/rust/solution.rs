pub fn lower_bound(xs: &[i64], target: i64) -> usize {
    // The answer is always in lo..=hi: everything left of lo is < target and
    // everything from hi on is >= target.
    let (mut lo, mut hi) = (0, xs.len());
    while lo < hi {
        let mid = lo + (hi - lo) / 2;
        if xs[mid] < target {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    lo
}
