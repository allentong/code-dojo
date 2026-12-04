mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn main() {
    let mut t = Suite::new();
    t.test("encode empty string", || eq(encode(""), String::new()));
    t.test("encode a single character", || eq(encode("a"), "1a".to_string()));
    t.test("encode runs", || eq(encode("aaabccdddd"), "3a1b2c4d".to_string()));
    t.test("encode with no repeats", || eq(encode("abcabc"), "1a1b1c1a1b1c".to_string()));
    t.test("spaces and punctuation are ordinary characters", || {
        eq(encode("  hi!!"), "2 1h1i2!".to_string())
    });
    t.test("counts can have several digits", || {
        eq(encode(&("a".repeat(12) + "b")), "12a1b".to_string())
    });
    t.test("decode empty string", || eq(decode(""), String::new()));
    t.test("decode runs", || eq(decode("3a1b2c4d"), "aaabccdddd".to_string()));
    t.test("decode multi-digit counts", || {
        eq(decode("10x2y"), "x".repeat(10) + "yy");
        eq(decode("100z"), "z".repeat(100));
    });
    t.test("decode spaces and punctuation", || eq(decode("2 1h1i2!"), "  hi!!".to_string()));
    t.test("round trip", || {
        let zs = "z".repeat(30);
        for s in ["hello  world", zs.as_str(), "a.b..c..."] {
            eq_msg(s, decode(&encode(s)).as_str(), s);
        }
    });
    t.test("long input round trip (200,000 chars)", || {
        // Run i has length (i % 9) + 1 and letter 'a' + (i % 26), so neighbouring
        // runs never share a letter and the expected encoding is the run list.
        let total = 200_000;
        let mut s = String::with_capacity(total);
        let mut expected = String::new();
        let mut i = 0;
        while s.len() < total {
            let len = (i % 9 + 1).min(total - s.len());
            let letter = (b'a' + (i % 26) as u8) as char;
            s.extend(std::iter::repeat_n(letter, len));
            expected.push_str(&format!("{len}{letter}"));
            i += 1;
        }
        let (encoded, decoded) = within(2000, "encode + decode of 200,000 chars", || {
            let encoded = encode(&s);
            let decoded = decode(&encoded);
            (encoded, decoded)
        });
        eq_msg("encoded length", encoded.len(), expected.len());
        check(encoded == expected, "encode output differs from the expected runs");
        eq_msg("decoded length", decoded.len(), s.len());
        check(decoded == s, "decode(encode(s)) differs from s");
    });
    t.run();
}
