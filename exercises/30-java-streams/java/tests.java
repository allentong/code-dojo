import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.SortedMap;

public class Main extends Dojo {
    static Order order(String id, String customer, String category, long cents, String date) {
        return new Order(id, customer, category, cents, LocalDate.parse(date));
    }

    // Deliberately unsorted. Totals: ada 11500, bob 18000, carol 11500, dan 16500.
    // Ties on amount: garden o03/o06 (4000), tools o02/o08 (12000); the later one comes first here.
    static final List<Order> ORDERS = List.of(
            order("o08", "dan", "tools", 12_000, "2024-03-03"),
            order("o06", "bob", "garden", 4_000, "2024-02-14"),
            order("o01", "ada", "books", 2_500, "2024-01-05"),
            order("o11", "carol", "tools", 5_000, "2024-03-21"),
            order("o03", "carol", "garden", 4_000, "2024-01-20"),
            order("o02", "bob", "tools", 12_000, "2024-01-09"),
            order("o10", "bob", "books", 2_000, "2024-03-15"),
            order("o05", "dan", "books", 1_500, "2024-02-11"),
            order("o12", "carol", "garden", 2_500, "2024-03-30"),
            order("o04", "ada", "tools", 8_000, "2024-02-02"),
            order("o09", "ada", "garden", 1_000, "2024-03-07"),
            order("o07", "dan", "books", 3_000, "2024-02-28"));

    static Order byId(String id) {
        return ORDERS.stream().filter(o -> o.id().equals(id)).findFirst().orElseThrow();
    }

    public static void main(String[] args) {
        test("revenue by category, ordered by category", () -> {
            SortedMap<String, Long> revenue = Solution.revenueByCategory(ORDERS);
            eq("keys", new ArrayList<>(revenue.keySet()), List.of("books", "garden", "tools"));
            eq("values", new ArrayList<>(revenue.values()), List.of(9_000L, 11_500L, 37_000L));
        });
        test("top customers, ties broken by name", () ->
                eq(Solution.topCustomers(ORDERS, 3), List.of(
                        new CustomerTotal("bob", 18_000),
                        new CustomerTotal("dan", 16_500),
                        new CustomerTotal("ada", 11_500))));
        test("top customers with n = 0 and n larger than the number of customers", () -> {
            eq("n = 0", Solution.topCustomers(ORDERS, 0), List.of());
            eq("n = 10", Solution.topCustomers(ORDERS, 10), List.of(
                    new CustomerTotal("bob", 18_000),
                    new CustomerTotal("dan", 16_500),
                    new CustomerTotal("ada", 11_500),
                    new CustomerTotal("carol", 11_500)));
        });
        test("monthly revenue, ordered by month", () -> {
            SortedMap<YearMonth, Long> monthly = Solution.monthlyRevenue(ORDERS);
            eq("keys", new ArrayList<>(monthly.keySet()),
                    List.of(YearMonth.of(2024, 1), YearMonth.of(2024, 2), YearMonth.of(2024, 3)));
            eq("values", new ArrayList<>(monthly.values()), List.of(18_500L, 16_500L, 22_500L));
        });
        test("largest order in a category", () -> eq(Solution.largestOrder(ORDERS, "books"), Optional.of(byId("o07"))));
        test("largest order tie goes to the earlier date", () -> {
            eq("garden", Solution.largestOrder(ORDERS, "garden"), Optional.of(byId("o03")));
            eq("tools", Solution.largestOrder(ORDERS, "tools"), Optional.of(byId("o02")));
        });
        test("largest order tie on amount and date goes to the smaller id", () -> {
            var sameDay = List.of(
                    order("o21", "ada", "books", 900, "2024-05-01"),
                    order("o13", "bob", "books", 900, "2024-05-01"),
                    order("o17", "carol", "books", 400, "2024-04-01"));
            eq(Solution.largestOrder(sameDay, "books").map(Order::id), Optional.of("o13"));
        });
        test("unknown category has no largest order", () ->
                eq(Solution.largestOrder(ORDERS, "toys"), Optional.empty()));
        test("customers by category are distinct and sorted", () ->
                eq(Solution.customersByCategory(ORDERS), Map.of(
                        "books", List.of("ada", "bob", "dan"),
                        "garden", List.of("ada", "bob", "carol"),
                        "tools", List.of("ada", "bob", "carol", "dan"))));
        test("every report on no orders is empty", () -> {
            List<Order> none = List.of();
            eq("revenueByCategory", Solution.revenueByCategory(none), Map.of());
            eq("topCustomers", Solution.topCustomers(none, 3), List.of());
            eq("monthlyRevenue", Solution.monthlyRevenue(none), Map.of());
            eq("largestOrder", Solution.largestOrder(none, "books"), Optional.empty());
            eq("customersByCategory", Solution.customersByCategory(none), Map.of());
        });
        test("result maps are SortedMap instances", () -> {
            Object revenue = Solution.revenueByCategory(ORDERS);
            Object monthly = Solution.monthlyRevenue(ORDERS);
            check(revenue instanceof SortedMap<?, ?> m && "books".equals(m.firstKey()),
                    "revenueByCategory should be a SortedMap starting at books");
            check(monthly instanceof SortedMap<?, ?> m && YearMonth.of(2024, 3).equals(m.lastKey()),
                    "monthlyRevenue should be a SortedMap ending at 2024-03");
        });
        runTests();
    }
}
