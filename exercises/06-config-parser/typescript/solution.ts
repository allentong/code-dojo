export type ConfigError =
  | { kind: "missing-equals"; line: number }
  | { kind: "empty-key"; line: number }
  | { kind: "duplicate-key"; line: number; key: string };

export type ParseResult =
  | { ok: true; config: Map<string, string> }
  | { ok: false; error: ConfigError };

export function parseConfig(text: string): ParseResult {
  const config = new Map<string, string>();
  for (const [index, rawLine] of text.split("\n").entries()) {
    const line = index + 1;
    const content = rawLine.trim();
    if (content === "" || content.startsWith("#")) continue;

    const equals = content.indexOf("=");
    if (equals === -1) return fail({ kind: "missing-equals", line });
    const key = content.slice(0, equals).trim();
    const value = content.slice(equals + 1).trim();
    if (key === "") return fail({ kind: "empty-key", line });
    if (config.has(key)) return fail({ kind: "duplicate-key", line, key });
    config.set(key, value);
  }
  return { ok: true, config };
}

function fail(error: ConfigError): ParseResult {
  return { ok: false, error };
}

export function formatError(error: ConfigError): string {
  switch (error.kind) {
    case "missing-equals":
      return `line ${error.line}: missing '='`;
    case "empty-key":
      return `line ${error.line}: empty key`;
    case "duplicate-key":
      return `line ${error.line}: duplicate key '${error.key}'`;
  }
}
