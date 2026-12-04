import static java.util.stream.Collectors.collectingAndThen;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.summingLong;
import static java.util.stream.Collectors.toCollection;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.SortedMap;
import java.util.TreeMap;
import java.util.TreeSet;

record Order(String id, String customer, String category, long amountCents, LocalDate date) {}
record CustomerTotal(String customer, long totalCents) {}

final class Solution {
    // max() under this order: largest amount; on a tie the earlier date, then the smaller id, ranks higher.
    private static final Comparator<Order> BY_SIZE = Comparator.comparingLong(Order::amountCents)
            .thenComparing(Order::date, Comparator.reverseOrder())
            .thenComparing(Order::id, Comparator.reverseOrder());

    static SortedMap<String, Long> revenueByCategory(List<Order> orders) {
        return orders.stream().collect(groupingBy(Order::category, TreeMap::new, summingLong(Order::amountCents)));
    }

    static List<CustomerTotal> topCustomers(List<Order> orders, int n) {
        return orders.stream()
                .collect(groupingBy(Order::customer, summingLong(Order::amountCents)))
                .entrySet().stream()
                .map(e -> new CustomerTotal(e.getKey(), e.getValue()))
                .sorted(Comparator.comparingLong(CustomerTotal::totalCents).reversed()
                        .thenComparing(CustomerTotal::customer))
                .limit(n)
                .toList();
    }

    static SortedMap<YearMonth, Long> monthlyRevenue(List<Order> orders) {
        return orders.stream()
                .collect(groupingBy(o -> YearMonth.from(o.date()), TreeMap::new, summingLong(Order::amountCents)));
    }

    static Optional<Order> largestOrder(List<Order> orders, String category) {
        return orders.stream().filter(o -> o.category().equals(category)).max(BY_SIZE);
    }

    static Map<String, List<String>> customersByCategory(List<Order> orders) {
        return orders.stream().collect(groupingBy(Order::category, TreeMap::new,
                mapping(Order::customer, collectingAndThen(toCollection(TreeSet::new), List::copyOf))));
    }
}
