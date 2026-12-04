final class Solution {
    static String encode(String s) {
        var out = new StringBuilder();
        int i = 0;
        while (i < s.length()) {
            char c = s.charAt(i);
            int end = i;
            while (end < s.length() && s.charAt(end) == c) {
                end++;
            }
            out.append(end - i).append(c);
            i = end;
        }
        return out.toString();
    }

    static String decode(String s) {
        var out = new StringBuilder();
        int count = 0;
        for (char c : s.toCharArray()) {
            if (c >= '0' && c <= '9') {
                count = count * 10 + (c - '0');
            } else {
                out.repeat(c, count);
                count = 0;
            }
        }
        return out.toString();
    }
}
