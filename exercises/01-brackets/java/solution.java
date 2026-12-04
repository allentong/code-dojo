import java.util.ArrayDeque;
import java.util.Deque;

final class Solution {
    static boolean isBalanced(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            switch (c) {
                case '(', '[', '{' -> stack.push(c);
                case ')', ']', '}' -> {
                    char opener = c == ')' ? '(' : c == ']' ? '[' : '{';
                    if (stack.isEmpty() || stack.pop() != opener) {
                        return false;
                    }
                }
                default -> {}
            }
        }
        return stack.isEmpty();
    }
}
