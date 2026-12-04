import java.util.Map;

/** The first problem found in a config text. The tests use this class; keep its shape. */
final class ConfigException extends Exception {
    enum Kind { MISSING_EQUALS, EMPTY_KEY, DUPLICATE_KEY }

    private final int line;
    private final Kind kind;
    private final String key; // null unless kind is DUPLICATE_KEY

    ConfigException(int line, Kind kind, String key) {
        super(message(line, kind, key));
        this.line = line;
        this.kind = kind;
        this.key = key;
    }

    int line() {
        return line;
    }

    Kind kind() {
        return kind;
    }

    String key() {
        return key;
    }

    /** "line 3: missing '='", "line 2: empty key" or "line 5: duplicate key 'port'". */
    static String message(int line, Kind kind, String key) {
        throw new UnsupportedOperationException("TODO: implement message");
    }
}

final class Solution {
    /**
     * Parses "key = value" lines into a map. Throws a ConfigException describing
     * the first broken line (1-based line numbers).
     */
    static Map<String, String> parseConfig(String text) throws ConfigException {
        throw new UnsupportedOperationException("TODO: implement parseConfig");
    }
}
