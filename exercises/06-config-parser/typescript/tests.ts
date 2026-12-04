import { eq, run, test } from "./dojo.js";
import { type ConfigError, formatError, type ParseResult, parseConfig } from "./solution.js";

const parsed = (entries: Record<string, string>): ParseResult => ({ ok: true, config: new Map(Object.entries(entries)) });
const failed = (error: ConfigError): ParseResult => ({ ok: false, error });

test("empty input gives an empty map", () => eq(parseConfig(""), parsed({})));
test("one pair per line", () => eq(parseConfig("a=1\nb=2"), parsed({ a: "1", b: "2" })));
test("keys and values are trimmed", () => {
  eq(parseConfig("  host =  example.com  "), parsed({ host: "example.com" }));
});
test("comments and blank lines are skipped", () => {
  eq(parseConfig("# c\n\n   # indented\nx = 1\n"), parsed({ x: "1" }));
});
test("the value keeps later '=' signs", () => {
  eq(parseConfig("url = http://x.test/?a=b"), parsed({ url: "http://x.test/?a=b" }));
});
test("an empty value is allowed", () => eq(parseConfig("empty ="), parsed({ empty: "" })));
test("CRLF line endings", () => eq(parseConfig("a=1\r\nb=2\r\n"), parsed({ a: "1", b: "2" })));
test("missing '=' reports its line", () => {
  eq(parseConfig("a=1\n\njust text"), failed({ kind: "missing-equals", line: 3 }));
});
test("empty key reports its line", () => eq(parseConfig("a=1\n = 2"), failed({ kind: "empty-key", line: 2 })));
test("duplicate key reports its line and the key", () => {
  eq(parseConfig("port=1\nhost=x\nport=2"), failed({ kind: "duplicate-key", line: 3, key: "port" }));
});
test("the first error wins", () => {
  eq(parseConfig("oops\n=1\na=1\na=2"), failed({ kind: "missing-equals", line: 1 }));
});
test("error messages", () => {
  eq(formatError({ kind: "missing-equals", line: 3 }), "line 3: missing '='");
  eq(formatError({ kind: "empty-key", line: 2 }), "line 2: empty key");
  eq(formatError({ kind: "duplicate-key", line: 5, key: "port" }), "line 5: duplicate key 'port'");
});
test("the result narrows on ok", () => {
  const result = parseConfig("host = example.com\nport = 8080");
  if (!result.ok) throw new Error(`unexpected error: ${formatError(result.error)}`);
  eq(result.config.get("port"), "8080");
  eq([...result.config.keys()], ["host", "port"], "keys in file order");
});

await run();
