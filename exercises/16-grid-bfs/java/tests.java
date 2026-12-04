import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Main extends Dojo {
    /**
     * A seeded 600 x 600 city: about 25% walls and 0.5% couriers, S in the
     * top-left corner and E in the bottom-right corner.
     */
    static List<String> cityGrid() {
        int n = 600;
        long state = 7;
        List<String> rows = new ArrayList<>();
        for (int r = 0; r < n; r++) {
            var row = new StringBuilder(n);
            for (int c = 0; c < n; c++) {
                state = state * 48271 % 2147483647;
                long v = state % 1000;
                row.append(v < 250 ? '#' : v < 255 ? 'C' : '.');
            }
            rows.add(row.toString());
        }
        rows.set(0, "S" + rows.get(0).substring(1));
        rows.set(n - 1, rows.get(n - 1).substring(0, n - 1) + "E");
        return rows;
    }

    public static void main(String[] args) {
        List<String> city = cityGrid();

        test("route: start next to end", () -> {
            eq(Solution.shortestRoute(List.of("SE")), 1);
            eq(Solution.shortestRoute(List.of("E", "S")), 1);
        });
        test("route: around the walls", () -> eq(Solution.shortestRoute(List.of("S.#.", ".##.", "...E")), 5));
        test("route: shortest of several paths", () ->
                eq(Solution.shortestRoute(List.of("S...#", ".##.#", ".#...", ".#.#.", "...#E")), 8));
        test("route: walled off", () -> {
            eq(Solution.shortestRoute(List.of("S#E")), -1);
            eq(Solution.shortestRoute(List.of("S.", "##", ".E")), -1);
        });
        test("route: every non-wall character is walkable", () ->
                eq(Solution.shortestRoute(List.of("S.C.x", "####.", "E....")), 10));
        test("route: single column", () -> eq(Solution.shortestRoute(List.of("S", ".", ".", "E")), 3));
        test("zones: no rows or no walkable cells", () -> {
            eq(Solution.countZones(List.of()), 0);
            eq(Solution.countZones(List.of("##", "##")), 0);
        });
        test("zones: separate regions", () ->
                eq(Solution.countZones(List.of("..#..", "..#..", "#####", ".#.#.")), 5));
        test("zones: diagonal neighbours are not connected", () -> {
            eq(Solution.countZones(List.of(".#", "#.")), 2);
            eq(Solution.countZones(List.of(".#.#", "#.#.", ".#.#", "#.#.")), 8);
        });
        test("zones: a winding region is one zone", () ->
                eq(Solution.countZones(List.of(".......", "######.", ".....#.", ".###.#.", ".#...#.", ".#####.", ".......")), 1));
        test("zones: 600 x 600 open grid is one zone", () -> {
            List<String> open = Collections.nCopies(600, ".".repeat(600));
            int[] zones = {0};
            within(1000, "600 x 600 open grid", () -> zones[0] = Solution.countZones(open));
            eq(zones[0], 1);
        });
        test("couriers: one courier in an open grid", () ->
                eq(Solution.distanceToCourier(List.of("...", ".C.", "...")),
                        new int[][] {{2, 1, 2}, {1, 0, 1}, {2, 1, 2}}));
        test("couriers: nearest of two, walls are -1", () ->
                eq(Solution.distanceToCourier(List.of("C..#", ".#..", "...C")),
                        new int[][] {{0, 1, 2, -1}, {1, -1, 2, 1}, {2, 2, 1, 0}}));
        test("couriers: cells no courier can reach are -1", () ->
                eq(Solution.distanceToCourier(List.of("C.#..", "..#..")),
                        new int[][] {{0, 1, -1, -1, -1}, {1, 2, -1, -1, -1}}));
        test("couriers: no couriers", () -> {
            eq(Solution.distanceToCourier(List.of("S.", ".E")), new int[][] {{-1, -1}, {-1, -1}});
            eq(Solution.distanceToCourier(List.of()), new int[][] {});
        });
        test("large: route across a 600 x 600 grid with walls", () -> {
            int[] route = {0};
            within(1000, "route on a 600 x 600 grid", () -> route[0] = Solution.shortestRoute(city));
            eq(route[0], 1198);
        });
        test("large: zones in a 600 x 600 grid with walls", () -> {
            int[] zones = {0};
            within(1000, "zones on a 600 x 600 grid", () -> zones[0] = Solution.countZones(city));
            eq(zones[0], 1236);
        });
        test("large: courier distances on a 600 x 600 grid with walls", () -> {
            int[][][] dist = {null};
            within(1000, "courier distances on a 600 x 600 grid", () -> dist[0] = Solution.distanceToCourier(city));
            eq("rows", dist[0].length, 600);
            long sum = 0;
            int unreachable = 0;
            int farthest = 0;
            for (int[] row : dist[0]) {
                eq("columns", row.length, 600);
                for (int d : row) {
                    if (d < 0) {
                        unreachable++;
                    } else {
                        sum += d;
                    }
                    farthest = Math.max(farthest, d);
                }
            }
            eq("sum of the distances", sum, 2_859_576L);
            eq("cells with -1", unreachable, 91_812);
            eq("largest distance", farthest, 38);
        });
        runTests();
    }
}
