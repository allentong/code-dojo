package main

func LongestUniqueRun(s string) int {
	lastSeen := make(map[rune]int)
	start, best := 0, 0 // start is the first index of the current run
	i := 0              // rune index; range over a string yields byte offsets
	for _, r := range s {
		// Only a repeat inside the current run moves the start. Older ones are
		// already behind it, and the start never moves backwards.
		if prev, ok := lastSeen[r]; ok && prev >= start {
			start = prev + 1
		}
		lastSeen[r] = i
		i++
		best = max(best, i-start)
	}
	return best
}

func BusiestWindow(timestamps []int64, windowMs int64) int {
	best, left := 0, 0
	for right, newest := range timestamps {
		// Drop everything too old to share a window with the newest timestamp.
		for newest-timestamps[left] >= windowMs {
			left++
		}
		best = max(best, right-left+1)
	}
	return best
}

// RateLimiter keeps each user's allowed timestamps inside the window, oldest
// first.
type RateLimiter struct {
	limit    int
	windowMs int64
	users    map[string][]int64
}

func NewRateLimiter(limit int, windowMs int64) *RateLimiter {
	return &RateLimiter{limit: limit, windowMs: windowMs, users: make(map[string][]int64)}
}

func (r *RateLimiter) Allow(userID string, nowMs int64) bool {
	times := r.users[userID]
	expired := nowMs - r.windowMs
	for len(times) > 0 && times[0] <= expired {
		times = times[1:]
	}
	allowed := len(times) < r.limit
	if allowed {
		times = append(times, nowMs)
	}
	// The slice header changed either way, so store it back.
	r.users[userID] = times
	return allowed
}
