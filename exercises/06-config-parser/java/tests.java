import java.util.Map;

public class Main extends Dojo {
    /** Shows that a checked exception passes through any method that declares it. */
    static int countKeys(String text) throws ConfigException {
        return Solution.parseConfig(text).size();
    }

    static void expectError(String text, ConfigException.Kind kind, int line, String key, String message) {
        var e = expectThrows(ConfigException.class, () -> Solution.parseConfig(text));
        eq("kind", e.kind(), kind);
        eq("line", e.line(), line);
        eq("key", e.key(), key);
        eq("message", e.getMessage(), message);
    }

    public static void main(String[] args) {
        test("empty input gives an empty map", () -> eq(Solution.parseConfig(""), Map.of()));
        test("two simple entries", () -> eq(Solution.parseConfig("a=1\nb=2"), Map.of("a", "1", "b", "2")));
        test("keys and values are trimmed", () ->
                eq(Solution.parseConfig("  host =  example.com  "), Map.of("host", "example.com")));
        test("comments and blank lines are skipped", () ->
                eq(Solution.parseConfig("# c\n\n   # indented\nx = 1\n"), Map.of("x", "1")));
        test("value keeps everything after the first '='", () ->
                eq(Solution.parseConfig("url = http://x.test/?a=b"), Map.of("url", "http://x.test/?a=b")));
        test("value may be empty", () -> eq(Solution.parseConfig("empty ="), Map.of("empty", "")));
        test("windows line endings", () -> eq(Solution.parseConfig("a=1\r\nb=2\r\n"), Map.of("a", "1", "b", "2")));
        test("missing '=' reports its line", () ->
                expectError("a=1\n\njust text", ConfigException.Kind.MISSING_EQUALS, 3, null, "line 3: missing '='"));
        test("empty key reports its line", () ->
                expectError("a=1\n = 2", ConfigException.Kind.EMPTY_KEY, 2, null, "line 2: empty key"));
        test("duplicate key reports its line and the key", () ->
                expectError("port=1\nhost=x\nport=2", ConfigException.Kind.DUPLICATE_KEY, 3, "port",
                        "line 3: duplicate key 'port'"));
        test("first error wins", () ->
                expectError("oops\n=1\na=1\na=2", ConfigException.Kind.MISSING_EQUALS, 1, null, "line 1: missing '='"));
        test("message format for all three kinds", () -> {
            eq(ConfigException.message(3, ConfigException.Kind.MISSING_EQUALS, null), "line 3: missing '='");
            eq(ConfigException.message(2, ConfigException.Kind.EMPTY_KEY, null), "line 2: empty key");
            eq(ConfigException.message(5, ConfigException.Kind.DUPLICATE_KEY, "port"), "line 5: duplicate key 'port'");
        });
        test("the checked exception propagates through a throws clause", () -> {
            eq(countKeys("a=1\nb=2"), 2);
            var e = expectThrows(ConfigException.class, () -> countKeys("a=1\nb"));
            eq(e.getMessage(), "line 2: missing '='");
        });
        runTests();
    }
}
