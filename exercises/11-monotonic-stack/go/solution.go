package main

func DaysUntilHigher(prices []int) []int {
	result := make([]int, len(prices))
	// Days still waiting for a higher price. Their prices never rise from the
	// bottom of the stack to the top, so only the top needs checking.
	var waiting []int
	for day, price := range prices {
		for len(waiting) > 0 && prices[waiting[len(waiting)-1]] < price {
			earlier := waiting[len(waiting)-1]
			waiting = waiting[:len(waiting)-1]
			result[earlier] = day - earlier
		}
		waiting = append(waiting, day)
	}
	return result
}

func RollingMax(values []int, k int) []int {
	result := make([]int, 0, max(0, len(values)-k+1))
	// Indexes whose values strictly fall from front to back, so the front is
	// the max of the current window. deque = deque[1:] pops the front in O(1).
	var deque []int
	for i, v := range values {
		for len(deque) > 0 && values[deque[len(deque)-1]] <= v {
			deque = deque[:len(deque)-1]
		}
		deque = append(deque, i)
		if deque[0] <= i-k {
			deque = deque[1:]
		}
		if i >= k-1 {
			result = append(result, values[deque[0]])
		}
	}
	return result
}

func LargestRectangle(heights []int) int64 {
	var best int64
	// Indexes of bars whose heights never fall from bottom to top. A bar is
	// popped when a lower one arrives: that is its right edge, and its left
	// edge is just past the bar below it on the stack.
	var stack []int
	for i := 0; i <= len(heights); i++ {
		h := 0 // a final bar of height 0 flushes the stack
		if i < len(heights) {
			h = heights[i]
		}
		for len(stack) > 0 && heights[stack[len(stack)-1]] >= h {
			top := stack[len(stack)-1]
			stack = stack[:len(stack)-1]
			left := 0
			if len(stack) > 0 {
				left = stack[len(stack)-1] + 1
			}
			best = max(best, int64(heights[top])*int64(i-left))
		}
		stack = append(stack, i)
	}
	return best
}
