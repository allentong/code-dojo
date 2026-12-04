import java.util.ArrayDeque;
import java.util.Deque;

final class Solution {
    static int[] daysUntilHigher(int[] prices) {
        int[] result = new int[prices.length];
        // Days still waiting for a higher price. Their prices never rise from
        // the bottom of the stack to the top, so only the top needs checking.
        Deque<Integer> waiting = new ArrayDeque<>();
        for (int day = 0; day < prices.length; day++) {
            while (!waiting.isEmpty() && prices[waiting.peek()] < prices[day]) {
                int earlier = waiting.pop();
                result[earlier] = day - earlier;
            }
            waiting.push(day);
        }
        return result;
    }

    static int[] rollingMax(int[] values, int k) {
        int[] result = new int[values.length - k + 1];
        // Indexes whose values strictly fall from front to back, so the front
        // is the max of the current window.
        Deque<Integer> deque = new ArrayDeque<>();
        for (int i = 0; i < values.length; i++) {
            while (!deque.isEmpty() && values[deque.peekLast()] <= values[i]) {
                deque.pollLast();
            }
            deque.addLast(i);
            if (deque.peekFirst() <= i - k) {
                deque.pollFirst();
            }
            if (i >= k - 1) {
                result[i - k + 1] = values[deque.peekFirst()];
            }
        }
        return result;
    }

    static long largestRectangle(int[] heights) {
        long best = 0;
        // Indexes of bars whose heights never fall from bottom to top. A bar is
        // popped when a lower one arrives: that is its right edge, and its left
        // edge is just past the bar below it on the stack.
        Deque<Integer> stack = new ArrayDeque<>();
        for (int i = 0; i <= heights.length; i++) {
            int h = i < heights.length ? heights[i] : 0; // a final 0 flushes the stack
            while (!stack.isEmpty() && heights[stack.peek()] >= h) {
                int top = stack.pop();
                int left = stack.isEmpty() ? 0 : stack.peek() + 1;
                best = Math.max(best, (long) heights[top] * (i - left));
            }
            stack.push(i);
        }
        return best;
    }
}
