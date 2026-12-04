public class Main extends Dojo {
    public static void main(String[] args) {
        test("encode empty string", () -> eq(Solution.encode(""), ""));
        test("encode single character", () -> eq(Solution.encode("a"), "1a"));
        test("encode runs", () -> eq(Solution.encode("aaabccdddd"), "3a1b2c4d"));
        test("encode without runs", () -> eq(Solution.encode("abcabc"), "1a1b1c1a1b1c"));
        test("spaces and punctuation are ordinary characters", () -> eq(Solution.encode("  hi!!"), "2 1h1i2!"));
        test("encode a run longer than nine", () -> eq(Solution.encode("a".repeat(12) + "b"), "12a1b"));
        test("decode empty string", () -> eq(Solution.decode(""), ""));
        test("decode runs", () -> eq(Solution.decode("3a1b2c4d"), "aaabccdddd"));
        test("decode multi-digit counts", () -> {
            eq(Solution.decode("10x2y"), "x".repeat(10) + "yy");
            eq(Solution.decode("100z"), "z".repeat(100));
        });
        test("decode spaces and punctuation", () -> eq(Solution.decode("2 1h1i2!"), "  hi!!"));
        test("round trip", () -> {
            for (String s : new String[] {"hello  world", "z".repeat(30), "a.b..c...", "x"}) {
                eq("decode(encode(" + show(s) + "))", Solution.decode(Solution.encode(s)), s);
            }
        });
        test("long input (200,000 characters) within 2 s", () -> {
            int total = 200_000;
            var input = new StringBuilder(total);
            var expected = new StringBuilder();
            for (int i = 0; input.length() < total; i++) {
                int run = Math.min(i % 9 + 1, total - input.length());
                char c = (char) ('a' + i % 26);
                input.repeat(c, run);
                expected.append(run).append(c);
            }
            String s = input.toString();
            within(2000, "encode + decode of 200,000 characters", () -> {
                String encoded = Solution.encode(s);
                check(encoded.equals(expected.toString()), "encode(s) is not the expected encoding");
                check(Solution.decode(encoded).equals(s), "decode(encode(s)) differs from s");
            });
        });
        runTests();
    }
}
