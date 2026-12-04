import java.util.List;

/** Stores scored words and suggests the best completions for a prefix. */
final class Autocomplete {
    // TODO: add your fields

    /** Creates an empty autocomplete. */
    Autocomplete() {
        throw new UnsupportedOperationException("TODO: implement Autocomplete");
    }

    /** Stores word (lowercase a to z, non-empty). Adding a stored word replaces its score. */
    void add(String word, int score) {
        throw new UnsupportedOperationException("TODO: implement add");
    }

    /** Deletes word. Returns false if it isn't stored. */
    boolean remove(String word) {
        throw new UnsupportedOperationException("TODO: implement remove");
    }

    /** How many stored words start with prefix. The empty prefix counts every word. */
    int countPrefix(String prefix) {
        throw new UnsupportedOperationException("TODO: implement countPrefix");
    }

    /** Up to k stored words starting with prefix: highest score first, ties alphabetical. */
    List<String> complete(String prefix, int k) {
        throw new UnsupportedOperationException("TODO: implement complete");
    }
}
