// Splits `totalCents` in proportion to `weights` with the largest remainder method.
export function split(totalCents: number, weights: number[]): number[] {
  const weightSum = weights.reduce((sum, w) => sum + w, 0);
  if (weightSum === 0) throw new Error("split needs at least one positive weight");
  const total = Math.abs(totalCents);
  const shares = weights.map((w) => Math.floor((total * w) / weightSum));
  const remainders = weights.map((w) => (total * w) % weightSum);
  const leftover = total - shares.reduce((sum, share) => sum + share, 0);
  const order = weights.map((_, i) => i).sort((a, b) => remainders[b] - remainders[a] || a - b);
  for (let i = 0; i < leftover; i++) shares[order[i]] += 1;
  // 0 - share rather than -share, so a zero share stays 0 instead of -0.
  return totalCents < 0 ? shares.map((share) => 0 - share) : shares;
}

// Formats cents as dollars: 1234567 -> "$12,345.67", -5 -> "-$0.05".
export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const dollars = String(Math.floor(abs / 100));
  const groups: string[] = [];
  for (let end = dollars.length; end > 0; end -= 3) groups.unshift(dollars.slice(Math.max(0, end - 3), end));
  return `${sign}$${groups.join(",")}.${String(abs % 100).padStart(2, "0")}`;
}
