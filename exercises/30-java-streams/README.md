# Order reports with streams (Java)

You get a list of orders. Answer five questions with the Stream API and `Collectors`. Using streams is the point of the exercise, so skip the for-loops.

```java
record Order(String id, String customer, String category, long amountCents, LocalDate date) {}
record CustomerTotal(String customer, long totalCents) {}
```

1. `revenueByCategory(orders)`: total `amountCents` per category, as a `SortedMap` ordered by category.
2. `topCustomers(orders, n)`: the `n` customers who spent the most, as `CustomerTotal`s. Highest total first, ties by customer name.
3. `monthlyRevenue(orders)`: total per `YearMonth`, as a `SortedMap` ordered by month.
4. `largestOrder(orders, category)`: the order with the highest amount in that category, or `Optional.empty()` if there is none. On a tie, pick the earlier date, then the smaller id.
5. `customersByCategory(orders)`: for each category, the distinct customers who ordered in it, sorted by name.

The records are in the starter. Don't change them.
