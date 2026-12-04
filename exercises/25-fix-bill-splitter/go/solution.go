package main

import (
	"cmp"
	"errors"
	"fmt"
	"slices"
	"strconv"
	"strings"
)

// ErrNoWeight means every weight is 0, or there are no weights.
var ErrNoWeight = errors.New("split: no positive weight")

// Split splits totalCents in proportion to weights with the largest
// remainder method.
func Split(totalCents int64, weights []int) ([]int64, error) {
	var weightSum int64
	for _, w := range weights {
		weightSum += int64(w)
	}
	if weightSum == 0 {
		return nil, ErrNoWeight
	}
	total := totalCents
	if total < 0 {
		total = -total
	}
	shares := make([]int64, len(weights))
	remainders := make([]int64, len(weights))
	leftover := total
	for i, w := range weights {
		shares[i] = total * int64(w) / weightSum
		remainders[i] = total * int64(w) % weightSum
		leftover -= shares[i]
	}
	order := make([]int, len(weights))
	for i := range order {
		order[i] = i
	}
	slices.SortFunc(order, func(a, b int) int {
		if c := cmp.Compare(remainders[b], remainders[a]); c != 0 {
			return c
		}
		return cmp.Compare(a, b)
	})
	for i := int64(0); i < leftover; i++ {
		shares[order[i]]++
	}
	if totalCents < 0 {
		for i := range shares {
			shares[i] = -shares[i]
		}
	}
	return shares, nil
}

// FormatCents formats cents as dollars: 1234567 -> "$12,345.67", -5 -> "-$0.05".
func FormatCents(cents int64) string {
	sign, abs := "", cents
	if cents < 0 {
		sign, abs = "-", -cents
	}
	digits := strconv.FormatInt(abs/100, 10)
	var dollars strings.Builder
	for i, digit := range digits {
		if i > 0 && (len(digits)-i)%3 == 0 {
			dollars.WriteByte(',')
		}
		dollars.WriteRune(digit)
	}
	return fmt.Sprintf("%s$%s.%02d", sign, dollars.String(), abs%100)
}
