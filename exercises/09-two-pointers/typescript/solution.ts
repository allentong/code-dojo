export function reconcile(a: number[], b: number[]): [onlyInA: number[], onlyInB: number[]] {
  const onlyInA: number[] = [];
  const onlyInB: number[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else if (a[i] < b[j]) {
      // b has passed a[i] without seeing it, so b doesn't have it.
      onlyInA.push(a[i++]);
    } else {
      onlyInB.push(b[j++]);
    }
  }
  // At most one list has anything left, and none of it has a match.
  while (i < a.length) onlyInA.push(a[i++]);
  while (j < b.length) onlyInB.push(b[j++]);
  return [onlyInA, onlyInB];
}

export function countPairsAtMost(amounts: number[], limit: number): number {
  let count = 0;
  let lo = 0;
  let hi = amounts.length - 1;
  while (lo < hi) {
    if (amounts[lo] + amounts[hi] <= limit) {
      // amounts[lo] also fits with every index between lo and hi.
      count += hi - lo;
      lo++;
    } else {
      // amounts[hi] is too big even for the smallest amount left.
      hi--;
    }
  }
  return count;
}
