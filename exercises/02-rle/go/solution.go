package main

import (
	"strconv"
	"strings"
)

func Encode(s string) string {
	// The input is ASCII, so working byte by byte is safe.
	var b strings.Builder
	for i := 0; i < len(s); {
		j := i
		for j < len(s) && s[j] == s[i] {
			j++
		}
		b.WriteString(strconv.Itoa(j - i))
		b.WriteByte(s[i])
		i = j
	}
	return b.String()
}

func Decode(s string) string {
	var b strings.Builder
	count := 0
	for i := 0; i < len(s); i++ {
		c := s[i]
		if '0' <= c && c <= '9' {
			count = count*10 + int(c-'0')
			continue
		}
		for range count {
			b.WriteByte(c)
		}
		count = 0
	}
	return b.String()
}
