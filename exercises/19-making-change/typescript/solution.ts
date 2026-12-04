export function fewestCoins(coins: number[], amount: number): number {
  // fewest[a] is the fewest coins that make a, or Infinity while a is unreachable.
  const fewest = new Array<number>(amount + 1).fill(Infinity);
  fewest[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const coin of coins) {
      if (coin <= a) fewest[a] = Math.min(fewest[a], fewest[a - coin] + 1);
    }
  }
  return fewest[amount] === Infinity ? -1 : fewest[amount];
}

export function waysToPay(coins: number[], amount: number): number {
  const ways = new Array<number>(amount + 1).fill(0);
  ways[0] = 1;
  // Coins in the outer loop: every combination is built in one coin order, so it is counted once.
  for (const coin of coins) {
    for (let a = coin; a <= amount; a++) ways[a] += ways[a - coin];
  }
  return ways[amount];
}

export function bestSchedule(payouts: number[]): number {
  let best = 0; // best total using the slots seen so far
  let bestBefore = 0; // best total without the most recent slot
  for (const payout of payouts) {
    const next = Math.max(best, bestBefore + payout);
    bestBefore = best;
    best = next;
  }
  return best;
}
