use std::collections::VecDeque;

pub fn days_until_higher(prices: &[i64]) -> Vec<usize> {
    let mut result = vec![0; prices.len()];
    // Days still waiting for a higher price. Their prices never rise from the
    // bottom of the stack to the top, so only the top needs checking.
    let mut waiting: Vec<usize> = Vec::new();
    for (day, &price) in prices.iter().enumerate() {
        while let Some(&earlier) = waiting.last() {
            if prices[earlier] >= price {
                break;
            }
            waiting.pop();
            result[earlier] = day - earlier;
        }
        waiting.push(day);
    }
    result
}

pub fn rolling_max(values: &[i64], k: usize) -> Vec<i64> {
    let mut result = Vec::with_capacity((values.len() + 1).saturating_sub(k));
    // Indexes whose values strictly fall from front to back, so the front is
    // the max of the current window.
    let mut deque: VecDeque<usize> = VecDeque::new();
    for (i, &v) in values.iter().enumerate() {
        while deque.back().is_some_and(|&j| values[j] <= v) {
            deque.pop_back();
        }
        deque.push_back(i);
        if deque.front().is_some_and(|&j| j + k <= i) {
            deque.pop_front();
        }
        if i + 1 >= k {
            result.push(values[deque[0]]);
        }
    }
    result
}

pub fn largest_rectangle(heights: &[u32]) -> u64 {
    let mut best = 0;
    // Indexes of bars whose heights never fall from bottom to top. A bar is
    // popped when a lower one arrives: that is its right edge, and its left
    // edge is just past the bar below it on the stack.
    let mut stack: Vec<usize> = Vec::new();
    for i in 0..=heights.len() {
        let h = heights.get(i).copied().unwrap_or(0); // a final 0 flushes the stack
        while let Some(&top) = stack.last() {
            if heights[top] < h {
                break;
            }
            stack.pop();
            let left = stack.last().map_or(0, |&below| below + 1);
            best = best.max(heights[top] as u64 * (i - left) as u64);
        }
        stack.push(i);
    }
    best
}
