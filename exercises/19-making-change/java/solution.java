import java.util.Arrays;

final class Solution {
    private static final int UNREACHABLE = Integer.MAX_VALUE;

    static int fewestCoins(int[] coins, int amount) {
        int[] fewest = new int[amount + 1];
        Arrays.fill(fewest, UNREACHABLE);
        fewest[0] = 0;
        for (int a = 1; a <= amount; a++) {
            for (int coin : coins) {
                if (coin <= a && fewest[a - coin] != UNREACHABLE) {
                    fewest[a] = Math.min(fewest[a], fewest[a - coin] + 1);
                }
            }
        }
        return fewest[amount] == UNREACHABLE ? -1 : fewest[amount];
    }

    static long waysToPay(int[] coins, int amount) {
        long[] ways = new long[amount + 1];
        ways[0] = 1;
        // Coins in the outer loop: every combination is built in one coin order, so it is counted once.
        for (int coin : coins) {
            for (int a = coin; a <= amount; a++) {
                ways[a] += ways[a - coin];
            }
        }
        return ways[amount];
    }

    static long bestSchedule(long[] payouts) {
        long best = 0; // best total using the slots seen so far
        long bestBefore = 0; // best total without the most recent slot
        for (long payout : payouts) {
            long next = Math.max(best, bestBefore + payout);
            bestBefore = best;
            best = next;
        }
        return best;
    }
}
