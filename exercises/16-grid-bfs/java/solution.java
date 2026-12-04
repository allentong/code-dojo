import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

final class Solution {
    private static final int[][] STEPS = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};

    /** Walkable neighbours of (r, c), as {row, column} pairs. */
    private static List<int[]> neighbours(List<String> grid, int r, int c) {
        List<int[]> out = new ArrayList<>(4);
        for (int[] step : STEPS) {
            int nr = r + step[0];
            int nc = c + step[1];
            if (nr >= 0 && nr < grid.size() && nc >= 0 && nc < grid.get(nr).length() && grid.get(nr).charAt(nc) != '#') {
                out.add(new int[] {nr, nc});
            }
        }
        return out;
    }

    private static List<int[]> cellsWith(List<String> grid, char ch) {
        List<int[]> found = new ArrayList<>();
        for (int r = 0; r < grid.size(); r++) {
            for (int c = 0; c < grid.get(r).length(); c++) {
                if (grid.get(r).charAt(c) == ch) {
                    found.add(new int[] {r, c});
                }
            }
        }
        return found;
    }

    /**
     * Breadth-first search from every source at once. Returns each cell's steps
     * to the nearest source, or -1 where no source can reach.
     */
    private static int[][] distancesFrom(List<String> grid, List<int[]> sources) {
        int[][] dist = new int[grid.size()][];
        for (int r = 0; r < grid.size(); r++) {
            dist[r] = new int[grid.get(r).length()];
            Arrays.fill(dist[r], -1);
        }
        var queue = new ArrayDeque<int[]>();
        for (int[] s : sources) {
            dist[s[0]][s[1]] = 0;
            queue.add(s);
        }
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            for (int[] n : neighbours(grid, cell[0], cell[1])) {
                if (dist[n[0]][n[1]] == -1) {
                    dist[n[0]][n[1]] = dist[cell[0]][cell[1]] + 1;
                    queue.add(n);
                }
            }
        }
        return dist;
    }

    static int shortestRoute(List<String> grid) {
        int[] end = cellsWith(grid, 'E').get(0);
        return distancesFrom(grid, cellsWith(grid, 'S'))[end[0]][end[1]];
    }

    static int countZones(List<String> grid) {
        boolean[][] seen = new boolean[grid.size()][];
        for (int r = 0; r < grid.size(); r++) {
            seen[r] = new boolean[grid.get(r).length()];
        }
        int zones = 0;
        for (int r = 0; r < grid.size(); r++) {
            for (int c = 0; c < grid.get(r).length(); c++) {
                if (grid.get(r).charAt(c) == '#' || seen[r][c]) {
                    continue;
                }
                zones++;
                // Flood the zone with an explicit stack; recursion this deep
                // would overflow the call stack.
                seen[r][c] = true;
                var stack = new ArrayDeque<int[]>();
                stack.push(new int[] {r, c});
                while (!stack.isEmpty()) {
                    int[] cell = stack.pop();
                    for (int[] n : neighbours(grid, cell[0], cell[1])) {
                        if (!seen[n[0]][n[1]]) {
                            seen[n[0]][n[1]] = true;
                            stack.push(n);
                        }
                    }
                }
            }
        }
        return zones;
    }

    static int[][] distanceToCourier(List<String> grid) {
        return distancesFrom(grid, cellsWith(grid, 'C'));
    }
}
