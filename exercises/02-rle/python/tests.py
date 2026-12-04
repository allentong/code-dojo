from dojo import eq, run_tests, test, within
from solution import decode, encode

test("encode empty string", lambda: eq(encode(""), ""))
test("encode a single character", lambda: eq(encode("a"), "1a"))
test("encode mixed runs", lambda: eq(encode("aaabccdddd"), "3a1b2c4d"))
test("encode with no repeated neighbours", lambda: eq(encode("abcabc"), "1a1b1c1a1b1c"))
test("spaces and punctuation are ordinary characters", lambda: eq(encode("  hi!!"), "2 1h1i2!"))
test("counts can have several digits", lambda: eq(encode("a" * 12 + "b"), "12a1b"))
test("decode empty string", lambda: eq(decode(""), ""))
test("decode mixed runs", lambda: eq(decode("3a1b2c4d"), "aaabccdddd"))


def decode_multi_digit() -> None:
    eq(decode("10x2y"), "xxxxxxxxxxyy")
    eq(decode("100z"), "z" * 100)


def decode_reverses_encode() -> None:
    for s in ["hello  world", "z" * 30, "a.b..c..."]:
        eq(decode(encode(s)), s, repr(s))


def eq_long(actual: str, expected: str, label: str) -> None:
    """Compares long strings and reports a short window around the first difference."""
    i = 0
    while i < len(actual) and i < len(expected) and actual[i] == expected[i]:
        i += 1
    eq(actual[i : i + 30], expected[i : i + 30], f"{label} from index {i}")


def long_round_trip() -> None:
    # Run i has length (i % 9) + 1 and letter 'a' + (i % 26); the last run is cut to fit.
    total = 800_000
    runs: list[str] = []
    encoded_runs: list[str] = []
    length = 0
    i = 0
    while length < total:
        n = min(i % 9 + 1, total - length)
        ch = chr(ord("a") + i % 26)
        runs.append(ch * n)
        encoded_runs.append(f"{n}{ch}")
        length += n
        i += 1
    s = "".join(runs)

    def round_trip() -> tuple[str, str]:
        encoded = encode(s)
        return encoded, decode(encoded)

    encoded, decoded = within(500, "encode + decode of 800,000 characters", round_trip)
    eq_long(encoded, "".join(encoded_runs), "encode(s)")
    eq_long(decoded, s, "decode(encode(s))")


test("decode multi-digit counts", decode_multi_digit)
test("decode spaces and punctuation", lambda: eq(decode("2 1h1i2!"), "  hi!!"))
test("decode reverses encode", decode_reverses_encode)
test("800,000 characters round trip within 0.5 seconds", long_round_trip)

run_tests()
