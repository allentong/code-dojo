import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;

record Dep(String before, String after) {}

final class CycleException extends Exception {
    private final List<String> blocked;

    CycleException(List<String> blocked) {
        super("cycle among: " + String.join(", ", blocked));
        this.blocked = List.copyOf(blocked);
    }

    List<String> blocked() {
        return blocked;
    }
}

final class Solution {
    static List<String> buildOrder(List<String> tasks, List<Dep> deps) throws CycleException {
        Map<String, List<String>> dependents = new HashMap<>();
        Map<String, Integer> waitingOn = new HashMap<>();
        for (String task : tasks) {
            dependents.put(task, new ArrayList<>());
            waitingOn.put(task, 0);
        }
        // A repeated dep is counted once per copy and released once per copy, so it needs no special case.
        for (Dep dep : deps) {
            dependents.get(dep.before()).add(dep.after());
            waitingOn.merge(dep.after(), 1, Integer::sum);
        }

        var ready = new PriorityQueue<String>();
        waitingOn.forEach((task, count) -> {
            if (count == 0) {
                ready.add(task);
            }
        });

        List<String> order = new ArrayList<>(tasks.size());
        while (!ready.isEmpty()) {
            String task = ready.poll();
            order.add(task);
            for (String next : dependents.get(task)) {
                if (waitingOn.merge(next, -1, Integer::sum) == 0) {
                    ready.add(next);
                }
            }
        }

        if (order.size() < tasks.size()) {
            List<String> blocked = waitingOn.entrySet().stream()
                    .filter(e -> e.getValue() > 0)
                    .map(Map.Entry::getKey)
                    .sorted()
                    .toList();
            throw new CycleException(blocked);
        }
        return order;
    }
}
