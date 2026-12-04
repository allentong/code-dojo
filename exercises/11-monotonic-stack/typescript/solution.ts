export function daysUntilHigher(prices: readonly number[]): number[] {
  const result = new Array<number>(prices.length).fill(0);
  // Days still waiting for a higher price. Their prices never rise from the
  // bottom of the stack to the top, so only the top needs checking.
  const waiting: number[] = [];
  for (let day = 0; day < prices.length; day++) {
    while (waiting.length > 0 && prices[waiting[waiting.length - 1]] < prices[day]) {
      const earlier = waiting.pop()!;
      result[earlier] = day - earlier;
    }
    waiting.push(day);
  }
  return result;
}

export function rollingMax(values: readonly number[], k: number): number[] {
  const result: number[] = [];
  // A deque of indexes whose values strictly fall from front to back, so the
  // front is the max of the window. It lives in deque[head..]: push and pop at
  // the back, and pop the front by moving head (shift() would be O(n)).
  const deque: number[] = [];
  let head = 0;
  for (let i = 0; i < values.length; i++) {
    while (deque.length > head && values[deque[deque.length - 1]] <= values[i]) deque.pop();
    deque.push(i);
    if (deque[head] <= i - k) head++;
    if (i >= k - 1) result.push(values[deque[head]]);
  }
  return result;
}

export function largestRectangle(heights: readonly number[]): number {
  let best = 0;
  // Indexes of bars whose heights never fall from bottom to top. A bar is
  // popped when a lower one arrives: that is its right edge, and its left
  // edge is just past the bar below it on the stack.
  const stack: number[] = [];
  for (let i = 0; i <= heights.length; i++) {
    const h = i < heights.length ? heights[i] : 0; // a final 0 flushes the stack
    while (stack.length > 0 && heights[stack[stack.length - 1]] >= h) {
      const top = stack.pop()!;
      const left = stack.length > 0 ? stack[stack.length - 1] + 1 : 0;
      best = Math.max(best, heights[top] * (i - left));
    }
    stack.push(i);
  }
  return best;
}
