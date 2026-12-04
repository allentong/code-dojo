package main

// LongestUniqueRun returns the length of the longest substring of s with no
// repeated character.
func LongestUniqueRun(s string) int {
	panic("TODO: implement LongestUniqueRun")
}

// BusiestWindow returns the largest number of timestamps inside any window
// [t, t+windowMs). timestamps are sorted ascending and may repeat; windowMs is
// at least 1.
func BusiestWindow(timestamps []int64, windowMs int64) int {
	panic("TODO: implement BusiestWindow")
}

// RateLimiter allows each user at most limit requests in any rolling window of
// windowMs milliseconds.
type RateLimiter struct {
	// your fields
}

func NewRateLimiter(limit int, windowMs int64) *RateLimiter {
	panic("TODO: implement NewRateLimiter")
}

// Allow reports whether the user has fewer than limit allowed requests with a
// timestamp greater than nowMs-windowMs. An allowed request counts; a denied
// one doesn't. nowMs never decreases from one call to the next.
func (r *RateLimiter) Allow(userID string, nowMs int64) bool {
	panic("TODO: implement Allow")
}
