import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.*;

// The tests use these records. Don't change them.
record Order(String id, String customer, String category, long amountCents, LocalDate date) {}
record CustomerTotal(String customer, long totalCents) {}

final class Solution {
    /** Total amountCents per category, ordered by category. */
    static SortedMap<String, Long> revenueByCategory(List<Order> orders) {
        throw new UnsupportedOperationException("TODO: implement revenueByCategory");
    }

    /** The n customers with the highest totals, highest first; ties by customer name. */
    static List<CustomerTotal> topCustomers(List<Order> orders, int n) {
        throw new UnsupportedOperationException("TODO: implement topCustomers");
    }

    /** Total amountCents per calendar month, ordered by month. */
    static SortedMap<YearMonth, Long> monthlyRevenue(List<Order> orders) {
        throw new UnsupportedOperationException("TODO: implement monthlyRevenue");
    }

    /** The largest order in category; ties go to the earlier date, then the smaller id. */
    static Optional<Order> largestOrder(List<Order> orders, String category) {
        throw new UnsupportedOperationException("TODO: implement largestOrder");
    }

    /** For each category, the distinct customers who ordered in it, sorted by name. */
    static Map<String, List<String>> customersByCategory(List<Order> orders) {
        throw new UnsupportedOperationException("TODO: implement customersByCategory");
    }
}
