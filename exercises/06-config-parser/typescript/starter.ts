// The first problem found in the input. `line` is 1-based.
export type ConfigError =
  | { kind: "missing-equals"; line: number }
  | { kind: "empty-key"; line: number }
  | { kind: "duplicate-key"; line: number; key: string };

export type ParseResult =
  | { ok: true; config: Map<string, string> }
  | { ok: false; error: ConfigError };

// Parse `key = value` lines into a map, or return the first error.
export function parseConfig(text: string): ParseResult {
  throw new Error("TODO: implement parseConfig");
}

// Render an error as "line 3: missing '='", "line 2: empty key" or
// "line 5: duplicate key 'port'".
export function formatError(error: ConfigError): string {
  throw new Error("TODO: implement formatError");
}
