import java.util.LinkedHashMap;
import java.util.Map;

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

    static String message(int line, Kind kind, String key) {
        return "line " + line + ": " + switch (kind) {
            case MISSING_EQUALS -> "missing '='";
            case EMPTY_KEY -> "empty key";
            case DUPLICATE_KEY -> "duplicate key '" + key + "'";
        };
    }
}

final class Solution {
    static Map<String, String> parseConfig(String text) throws ConfigException {
        Map<String, String> config = new LinkedHashMap<>();
        String[] lines = text.split("\n");
        for (int i = 0; i < lines.length; i++) {
            int lineNo = i + 1;
            String line = lines[i].strip();
            if (line.isEmpty() || line.startsWith("#")) {
                continue;
            }
            int eq = line.indexOf('=');
            if (eq < 0) {
                throw new ConfigException(lineNo, ConfigException.Kind.MISSING_EQUALS, null);
            }
            String key = line.substring(0, eq).strip();
            if (key.isEmpty()) {
                throw new ConfigException(lineNo, ConfigException.Kind.EMPTY_KEY, null);
            }
            if (config.putIfAbsent(key, line.substring(eq + 1).strip()) != null) {
                throw new ConfigException(lineNo, ConfigException.Kind.DUPLICATE_KEY, key);
            }
        }
        return config;
    }
}
