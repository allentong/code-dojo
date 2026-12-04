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

// dojoDeepEqual is reflect.DeepEqual, except a nil slice or map equals an empty one at any depth,
// so a solution isn't failed for returning []int{} where the test wrote nil, or the reverse.
func dojoDeepEqual(a, b any) bool {
	return dojoEqual(reflect.ValueOf(a), reflect.ValueOf(b), map[dojoVisit]bool{})
}

type dojoVisit struct {
	a, b uintptr
	t    reflect.Type
}

func dojoEqual(a, b reflect.Value, seen map[dojoVisit]bool) bool {
	if !a.IsValid() || !b.IsValid() {
		return a.IsValid() == b.IsValid()
	}
	if a.Type() != b.Type() {
		return false
	}
	// Cyclic structures: assume equal on a revisit, as reflect.DeepEqual does.
	switch a.Kind() {
	case reflect.Pointer, reflect.Map:
		if a.Pointer() != 0 && b.Pointer() != 0 {
			v := dojoVisit{a.Pointer(), b.Pointer(), a.Type()}
			if seen[v] {
				return true
			}
			seen[v] = true
		}
	}
	switch a.Kind() {
	case reflect.Slice, reflect.Array:
		if a.Len() != b.Len() {
			return false
		}
		for i := 0; i < a.Len(); i++ {
			if !dojoEqual(a.Index(i), b.Index(i), seen) {
				return false
			}
		}
		return true
	case reflect.Map:
		if a.Len() != b.Len() {
			return false
		}
		for it := a.MapRange(); it.Next(); {
			bv := b.MapIndex(it.Key())
			if !bv.IsValid() || !dojoEqual(it.Value(), bv, seen) {
				return false
			}
		}
		return true
	case reflect.Struct:
		for i := 0; i < a.NumField(); i++ {
			if !dojoEqual(a.Field(i), b.Field(i), seen) {
				return false
			}
		}
		return true
	case reflect.Pointer, reflect.Interface:
		if a.IsNil() || b.IsNil() {
			return a.IsNil() == b.IsNil()
		}
		return dojoEqual(a.Elem(), b.Elem(), seen)
	case reflect.Bool:
		return a.Bool() == b.Bool()
	case reflect.Int, reflect.Int8, reflect.Int16, reflect.Int32, reflect.Int64:
		return a.Int() == b.Int()
	case reflect.Uint, reflect.Uint8, reflect.Uint16, reflect.Uint32, reflect.Uint64, reflect.Uintptr:
		return a.Uint() == b.Uint()
	case reflect.Float32, reflect.Float64:
		return a.Float() == b.Float()
	case reflect.Complex64, reflect.Complex128:
		return a.Complex() == b.Complex()
	case reflect.String:
		return a.String() == b.String()
	case reflect.Func:
		return a.IsNil() && b.IsNil()
	default: // Chan, UnsafePointer
		return a.Pointer() == b.Pointer()
	}
}

func dojoEmit(parts ...string) {
	r := strings.NewReplacer("\\", "\\\\", "\t", "\\t", "\r", "\\r", "\n", "\\n")
	out := []string{"@@DOJO"}
	for _, p := range parts {
		out = append(out, r.Replace(p))
	}
	fmt.Fprintln(os.Stdout, strings.Join(out, "\t"))
}
