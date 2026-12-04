// Test helpers for Go exercises. The server copies this file next to your
// solution.go and the exercise's tests (main.go). Everything is package main.
package main

import (
	"fmt"
	"os"
	"reflect"
	"runtime"
	"strings"
	"time"
)

type dojoFailure struct{ msg string }

type dojoTest struct {
	name string
	body func()
}

var dojoTests []dojoTest

// Test registers a test case.
func Test(name string, body func()) {
	dojoTests = append(dojoTests, dojoTest{name, body})
}

// Equal fails the test unless actual and expected are deeply equal.
// Nil and empty slices or maps count as equal.
func Equal[T any](actual, expected T) {
	if !dojoDeepEqual(actual, expected) {
		panic(dojoFailure{fmt.Sprintf("expected %#v, got %#v", expected, actual)})
	}
}

// EqualMsg is Equal with a label in front of the failure message.
func EqualMsg[T any](label string, actual, expected T) {
	if !dojoDeepEqual(actual, expected) {
		panic(dojoFailure{fmt.Sprintf("%s: expected %#v, got %#v", label, expected, actual)})
	}
}

// Check fails the test with message unless condition holds.
func Check(condition bool, format string, args ...any) {
	if !condition {
		panic(dojoFailure{fmt.Sprintf(format, args...)})
	}
}

// Within fails the test unless body finishes within ms milliseconds.
func Within(ms int64, what string, body func()) {
	start := time.Now()
	body()
	took := time.Since(start).Milliseconds()
	if took > ms {
		panic(dojoFailure{fmt.Sprintf("%s took %d ms; the limit is %d ms", what, took, ms)})
	}
}

// RunTests runs every registered test and prints the results.
func RunTests() {
	dojoEmit("PLAN", fmt.Sprint(len(dojoTests)))
	for _, t := range dojoTests {
		dojoEmit("START", t.name)
		if msg, ok := dojoRunOne(t.body); ok {
			dojoEmit("PASS", t.name)
		} else {
			dojoEmit("FAIL", t.name, msg)
		}
	}
	dojoEmit("DONE")
}

func dojoRunOne(body func()) (msg string, ok bool) {
	defer func() {
		r := recover()
		if r == nil {
			return
		}
		ok = false
		if f, isFailure := r.(dojoFailure); isFailure {
			msg = f.msg
			return
		}
		msg = fmt.Sprintf("panic: %v%s", r, dojoPanicSite())
	}()
	body()
	return "", true
}

func dojoPanicSite() string {
	pc := make([]uintptr, 64)
	n := runtime.Callers(3, pc)
	frames := runtime.CallersFrames(pc[:n])
	for {
		f, more := frames.Next()
		if strings.HasSuffix(f.File, "/solution.go") {
			return fmt.Sprintf(" (solution.go:%d)", f.Line)
		}
		if !more {
			return ""
		}
	}
}

func dojoDeepEqual(a, b any) bool {
	va, vb := reflect.ValueOf(a), reflect.ValueOf(b)
	if va.IsValid() && vb.IsValid() && va.Type() == vb.Type() {
		switch va.Kind() {
		case reflect.Slice, reflect.Map:
			if va.Len() == 0 && vb.Len() == 0 {
				return true
			}
		}
	}
	return reflect.DeepEqual(a, b)
}

func dojoEmit(parts ...string) {
	r := strings.NewReplacer("\\", "\\\\", "\t", "\\t", "\r", "\\r", "\n", "\\n")
	out := []string{"@@DOJO"}
	for _, p := range parts {
		out = append(out, r.Replace(p))
	}
	fmt.Fprintln(os.Stdout, strings.Join(out, "\t"))
}
