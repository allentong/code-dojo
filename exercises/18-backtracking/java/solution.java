import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

final class Solution {
    static List<List<Integer>> bundles(int[] prices, int budget) {
        int[] sorted = prices.clone();
        Arrays.sort(sorted);
        List<List<Integer>> results = new ArrayList<>();
        addBundles(sorted, 0, budget, new ArrayList<>(), results);
        return results;
    }

    /** Completes bundle with prices from sorted[from..], so it stays ascending and no combination is built twice. */
    private static void addBundles(int[] sorted, int from, int remaining, List<Integer> bundle, List<List<Integer>> results) {
        if (remaining == 0) {
            results.add(List.copyOf(bundle));
            return;
        }
        for (int i = from; i < sorted.length && sorted[i] <= remaining; i++) {
            bundle.add(sorted[i]);
            addBundles(sorted, i, remaining - sorted[i], bundle, results);
            bundle.remove(bundle.size() - 1);
        }
    }

    static List<List<String>> orderings(List<String> items) {
        List<String> sorted = items.stream().sorted().toList();
        List<List<String>> results = new ArrayList<>();
        addOrderings(sorted, new boolean[sorted.size()], new ArrayList<>(), results);
        return results;
    }

    private static void addOrderings(List<String> sorted, boolean[] used, List<String> order, List<List<String>> results) {
        if (order.size() == sorted.size()) {
            results.add(List.copyOf(order));
            return;
        }
        for (int i = 0; i < sorted.size(); i++) {
            if (used[i]) {
                continue;
            }
            used[i] = true;
            order.add(sorted.get(i));
            addOrderings(sorted, used, order, results);
            order.remove(order.size() - 1);
            used[i] = false;
        }
    }

    static List<String> splitPhrase(String text, List<String> words) {
        var search = new PhraseSearch(text, words);
        search.extend(0);
        Collections.sort(search.results);
        return search.results;
    }

    private static final class PhraseSearch {
        final String text;
        final List<String> words;
        /** deadEnd[i] is true once text.substring(i) is known to have no split. Without it, a long text with no answer is explored exponentially many times. */
        final boolean[] deadEnd;
        final List<String> picked = new ArrayList<>();
        final List<String> results = new ArrayList<>();

        PhraseSearch(String text, List<String> words) {
            this.text = text;
            this.words = words;
            this.deadEnd = new boolean[text.length() + 1];
        }

        /** Adds every split of text.substring(start) to results; returns whether there was one. */
        boolean extend(int start) {
            if (start == text.length()) {
                results.add(String.join(" ", picked));
                return true;
            }
            if (deadEnd[start]) {
                return false;
            }
            boolean found = false;
            for (String word : words) {
                if (text.startsWith(word, start)) {
                    picked.add(word);
                    found |= extend(start + word.length());
                    picked.remove(picked.size() - 1);
                }
            }
            deadEnd[start] = !found;
            return found;
        }
    }
}
