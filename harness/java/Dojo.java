// Test helpers for Java exercises. The server copies this file next to your
// Solution.java and the exercise's tests (Main.java). Main extends Dojo, so
// tests call test(...), eq(...) and check(...) directly.
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

class Dojo {
    interface Body {
        void run() throws Throwable;
    }

    static final class Failure extends RuntimeException {
        Failure(String message) {
            super(message, null, false, false);
        }
    }

    private record Case(String name, Body body) {}

    private static final List<Case> TESTS = new ArrayList<>();

    static void test(String name, Body body) {
        TESTS.add(new Case(name, body));
    }

    static void eq(Object actual, Object expected) {
        eq("", actual, expected);
    }

    static void eq(String label, Object actual, Object expected) {
        if (!Objects.deepEquals(actual, expected)) {
            String prefix = label.isEmpty() ? "" : label + ": ";
            throw new Failure(prefix + "expected " + show(expected) + ", got " + show(actual));
        }
    }

    static void check(boolean condition, String message) {
        if (!condition) {
            throw new Failure(message);
        }
    }

    /** Runs body and fails unless it finishes within ms milliseconds. */
    static void within(long ms, String what, Body body) throws Throwable {
        long start = System.nanoTime();
        body.run();
        long took = (System.nanoTime() - start) / 1_000_000;
        if (took > ms) {
            throw new Failure(what + " took " + took + " ms; the limit is " + ms + " ms");
        }
    }

    /** Fails unless body throws an exception of the given type; returns it. */
    static <E extends Throwable> E expectThrows(Class<E> type, Body body) {
        try {
            body.run();
        } catch (Throwable t) {
            if (type.isInstance(t)) {
                return type.cast(t);
            }
            throw new Failure("expected " + type.getSimpleName() + ", but got " + t);
        }
        throw new Failure("expected " + type.getSimpleName() + " to be thrown, but nothing was thrown");
    }

    static void runTests() {
        emit("PLAN", String.valueOf(TESTS.size()));
        for (Case c : TESTS) {
            emit("START", c.name());
            try {
                c.body().run();
                emit("PASS", c.name());
            } catch (Failure f) {
                emit("FAIL", c.name(), f.getMessage());
            } catch (Throwable t) {
                emit("FAIL", c.name(), "threw " + t + site(t));
            }
        }
        emit("DONE");
    }

    static String show(Object value) {
        if (value == null) return "null";
        if (value instanceof String s) return '"' + s + '"';
        if (value instanceof Object[] a) return Arrays.deepToString(a);
        if (value instanceof int[] a) return Arrays.toString(a);
        if (value instanceof long[] a) return Arrays.toString(a);
        if (value instanceof char[] a) return Arrays.toString(a);
        if (value instanceof boolean[] a) return Arrays.toString(a);
        if (value instanceof double[] a) return Arrays.toString(a);
        String s = String.valueOf(value);
        return s.length() > 400 ? s.substring(0, 400) + "..." : s;
    }

    private static String site(Throwable t) {
        for (StackTraceElement e : t.getStackTrace()) {
            if ("Solution.java".equals(e.getFileName())) {
                return " (Solution.java:" + e.getLineNumber() + ")";
            }
        }
        return "";
    }

    private static String escape(String s) {
        return s.replace("\\", "\\\\").replace("\t", "\\t").replace("\r", "\\r").replace("\n", "\\n");
    }

    private static void emit(String... parts) {
        StringBuilder line = new StringBuilder("@@DOJO");
        for (String p : parts) {
            line.append('\t').append(escape(p == null ? "null" : p));
        }
        System.out.println(line);
        System.out.flush();
    }
}
