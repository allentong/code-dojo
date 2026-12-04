import java.util.List;

// The tests use Dep and CycleException. Keep them.

/** A dependency: before must run before after. */
record Dep(String before, String after) {}

/** Thrown when some tasks can never run because of a cycle. */
final class CycleException extends Exception {
    private final List<String> blocked;

    CycleException(List<String> blocked) {
        super("cycle among: " + String.join(", ", blocked));
        this.blocked = List.copyOf(blocked);
    }

    /** Every task that couldn't be scheduled, sorted alphabetically. */
    List<String> blocked() {
        return blocked;
    }
}

final class Solution {
    /**
     * Returns every task once, each after all its prerequisites. When several
     * tasks are ready, the alphabetically smallest runs first. Throws a
     * CycleException listing every task that can never run.
     */
    static List<String> buildOrder(List<String> tasks, List<Dep> deps) throws CycleException {
        throw new UnsupportedOperationException("TODO: implement buildOrder");
    }
}
