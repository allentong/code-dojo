import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Stores scored words and suggests the best completions for a prefix. */
final class Autocomplete {
    /** count is how many stored words pass through or end at this node. */
    private static final class TrieNode {
        final TrieNode[] children = new TrieNode[26];
        boolean isWord;
        int score;
        int count;
    }

    private record Scored(String word, int score) {}

    private static final Comparator<Scored> BEST_FIRST =
            Comparator.comparingInt(Scored::score).reversed().thenComparing(Scored::word);

    private final TrieNode root = new TrieNode();

    Autocomplete() {}

    /** The node for prefix, or null if no stored word starts with it. */
    private TrieNode find(String prefix) {
        TrieNode node = root;
        for (int i = 0; i < prefix.length() && node != null; i++) {
            node = node.children[prefix.charAt(i) - 'a'];
        }
        return node;
    }

    void add(String word, int score) {
        TrieNode end = find(word);
        int bump = end != null && end.isWord ? 0 : 1;
        TrieNode node = root;
        node.count += bump;
        for (int i = 0; i < word.length(); i++) {
            int c = word.charAt(i) - 'a';
            if (node.children[c] == null) {
                node.children[c] = new TrieNode();
            }
            node = node.children[c];
            node.count += bump;
        }
        node.isWord = true;
        node.score = score;
    }

    boolean remove(String word) {
        TrieNode end = find(word);
        if (end == null || !end.isWord) {
            return false;
        }
        TrieNode node = root;
        node.count--;
        for (int i = 0; i < word.length(); i++) {
            int c = word.charAt(i) - 'a';
            TrieNode child = node.children[c];
            if (--child.count == 0) {
                // No other word uses this branch, so drop all of it.
                node.children[c] = null;
                return true;
            }
            node = child;
        }
        node.isWord = false;
        return true;
    }

    int countPrefix(String prefix) {
        TrieNode node = find(prefix);
        return node == null ? 0 : node.count;
    }

    List<String> complete(String prefix, int k) {
        TrieNode node = find(prefix);
        List<Scored> found = new ArrayList<>();
        if (node != null) {
            collect(node, new StringBuilder(prefix), found);
        }
        found.sort(BEST_FIRST);
        List<String> out = new ArrayList<>();
        for (int i = 0; i < Math.min(k, found.size()); i++) {
            out.add(found.get(i).word());
        }
        return out;
    }

    private static void collect(TrieNode node, StringBuilder path, List<Scored> found) {
        if (node.isWord) {
            found.add(new Scored(path.toString(), node.score));
        }
        for (int c = 0; c < 26; c++) {
            if (node.children[c] != null) {
                path.append((char) ('a' + c));
                collect(node.children[c], path, found);
                path.setLength(path.length() - 1);
            }
        }
    }
}
