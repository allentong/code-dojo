import { eq, run, test, within } from "./dojo.js";
import { decode, encode } from "./solution.js";

test("encode empty string", () => eq(encode(""), ""));
test("encode a single character", () => eq(encode("a"), "1a"));
test("encode mixed runs", () => eq(encode("aaabccdddd"), "3a1b2c4d"));
test("encode with no repeated neighbours", () => eq(encode("abcabc"), "1a1b1c1a1b1c"));
test("spaces and punctuation are ordinary characters", () => eq(encode("  hi!!"), "2 1h1i2!"));
test("counts can have several digits", () => eq(encode("a".repeat(12) + "b"), "12a1b"));
test("decode empty string", () => eq(decode(""), ""));
test("decode mixed runs", () => eq(decode("3a1b2c4d"), "aaabccdddd"));
test("decode multi-digit counts", () => {
  eq(decode("10x2y"), "xxxxxxxxxxyy");
  eq(decode("100z"), "z".repeat(100));
});
test("decode spaces and punctuation", () => eq(decode("2 1h1i2!"), "  hi!!"));
test("decode reverses encode", () => {
  for (const s of ["hello  world", "z".repeat(30), "a.b..c..."]) {
    eq(decode(encode(s)), s, JSON.stringify(s));
  }
});
test("200,000 characters round trip within 2 seconds", () => {
  // Run i has length (i % 9) + 1 and letter 'a' + (i % 26); the last run is cut to fit.
  const total = 200_000;
  const runs: string[] = [];
  const encodedRuns: string[] = [];
  let length = 0;
  for (let i = 0; length < total; i++) {
    const n = Math.min((i % 9) + 1, total - length);
    const ch = String.fromCharCode(97 + (i % 26));
    runs.push(ch.repeat(n));
    encodedRuns.push(`${n}${ch}`);
    length += n;
  }
  const s = runs.join("");

  const [encoded, decoded] = within(2000, "encode + decode of 200,000 characters", () => {
    const encoded = encode(s);
    return [encoded, decode(encoded)];
  });
  eqLong(encoded, encodedRuns.join(""), "encode(s)");
  eqLong(decoded, s, "decode(encode(s))");
});

// Compares long strings and reports a short window around the first difference.
function eqLong(actual: string, expected: string, label: string): void {
  let i = 0;
  while (i < actual.length && i < expected.length && actual[i] === expected[i]) i++;
  eq(actual.slice(i, i + 30), expected.slice(i, i + 30), `${label} from index ${i}`);
}

await run();
