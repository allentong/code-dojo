import java.util.Arrays;
import java.util.Locale;

final class Solution {
    /**
     * Splits totalCents in proportion to weights with the largest remainder method.
     * Throws IllegalArgumentException when no weight is positive.
     */
    static long[] split(long totalCents, int[] weights) {
        long weightSum = 0;
        for (int w : weights) {
            weightSum += w;
        }
        if (weightSum == 0) {
            throw new IllegalArgumentException("split needs at least one positive weight");
        }
        long total = Math.abs(totalCents);
        long[] shares = new long[weights.length];
        long[] remainders = new long[weights.length];
        long leftover = total;
        for (int i = 0; i < weights.length; i++) {
            shares[i] = total * weights[i] / weightSum;
            remainders[i] = total * weights[i] % weightSum;
            leftover -= shares[i];
        }
        Integer[] order = new Integer[weights.length];
        for (int i = 0; i < order.length; i++) {
            order[i] = i;
        }
        Arrays.sort(order, (a, b) -> {
            int byRemainder = Long.compare(remainders[b], remainders[a]);
            return byRemainder != 0 ? byRemainder : Integer.compare(a, b);
        });
        for (int i = 0; i < leftover; i++) {
            shares[order[i]]++;
        }
        if (totalCents < 0) {
            for (int i = 0; i < shares.length; i++) {
                shares[i] = -shares[i];
            }
        }
        return shares;
    }

    /** Formats cents as dollars: 1234567 -> "$12,345.67", -5 -> "-$0.05". */
    static String formatCents(long cents) {
        String sign = cents < 0 ? "-" : "";
        long abs = Math.abs(cents);
        return String.format(Locale.ROOT, "%s$%,d.%02d", sign, abs / 100, abs % 100);
    }
}
