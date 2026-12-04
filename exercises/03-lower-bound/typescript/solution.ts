export function lowerBound(xs: readonly number[], target: number): number {
  // The answer is always in [lo, hi]; each step halves that window.
  let lo = 0;
  let hi = xs.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (xs[mid] < target) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}
