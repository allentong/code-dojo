import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalLong;
import java.util.PriorityQueue;

/**
 * Balances in integer cents. Every method first runs the scheduled payments
 * that are due at its timestamp, then does its own work.
 */
final class Ledger {
    private static final class Account {
        long balance;
        long outgoing;
    }

    /** A transferOnce call's arguments and the result it returned. */
    private record OnceCall(String from, String to, long cents, OptionalLong result) {}

    /** seq is the creation number, which breaks ties between equal due times. */
    private record Payment(String id, String owner, long cents, long due, long seq) {}

    private static final Comparator<Map.Entry<String, Account>> BY_SPENDING =
        Comparator.<Map.Entry<String, Account>>comparingLong(e -> e.getValue().outgoing)
            .reversed()
            .thenComparing(Map.Entry.comparingByKey());

    private final Map<String, Account> accounts = new HashMap<>();
    private final Map<String, OnceCall> onceCalls = new HashMap<>();
    private final Map<String, Payment> pending = new HashMap<>();
    /**
     * Earliest due first. Cancelled payments stay here until they reach the
     * head; they are no longer in pending.
     */
    private final PriorityQueue<Payment> queue =
        new PriorityQueue<>(Comparator.comparingLong(Payment::due).thenComparingLong(Payment::seq));
    private long paymentCount;

    Ledger() {}

    boolean createAccount(long ts, String id) {
        runDuePayments(ts);
        return accounts.putIfAbsent(id, new Account()) == null;
    }

    OptionalLong deposit(long ts, String id, long cents) {
        runDuePayments(ts);
        Account account = accounts.get(id);
        if (account == null) {
            return OptionalLong.empty();
        }
        account.balance += cents;
        return OptionalLong.of(account.balance);
    }

    OptionalLong transfer(long ts, String from, String to, long cents) {
        runDuePayments(ts);
        return move(from, to, cents);
    }

    List<String> topSpenders(long ts, int n) {
        runDuePayments(ts);
        return accounts.entrySet().stream()
            .sorted(BY_SPENDING)
            .limit(n)
            .map(e -> e.getKey() + "(" + e.getValue().outgoing + ")")
            .toList();
    }

    OptionalLong transferOnce(long ts, String key, String from, String to, long cents) {
        runDuePayments(ts);
        OnceCall earlier = onceCalls.get(key);
        if (earlier != null) {
            boolean same = earlier.from().equals(from) && earlier.to().equals(to) && earlier.cents() == cents;
            return same ? earlier.result() : OptionalLong.empty();
        }
        OptionalLong result = move(from, to, cents);
        onceCalls.put(key, new OnceCall(from, to, cents, result));
        return result;
    }

    Optional<String> schedulePayment(long ts, String id, long cents, long delay) {
        runDuePayments(ts);
        if (!accounts.containsKey(id)) {
            return Optional.empty();
        }
        paymentCount++;
        var payment = new Payment("payment" + paymentCount, id, cents, ts + delay, paymentCount);
        pending.put(payment.id(), payment);
        queue.add(payment);
        return Optional.of(payment.id());
    }

    boolean cancelPayment(long ts, String id, String paymentId) {
        runDuePayments(ts);
        Payment payment = pending.get(paymentId);
        if (payment == null || !payment.owner().equals(id)) {
            return false;
        }
        pending.remove(paymentId);
        return true;
    }

    /** A transfer without the timestamp. Checks everything before it changes anything. */
    private OptionalLong move(String from, String to, long cents) {
        Account source = accounts.get(from);
        Account target = accounts.get(to);
        if (source == null || target == null || source == target || source.balance < cents) {
            return OptionalLong.empty();
        }
        source.balance -= cents;
        source.outgoing += cents;
        target.balance += cents;
        return OptionalLong.of(source.balance);
    }

    private void runDuePayments(long ts) {
        while (!queue.isEmpty() && queue.peek().due() <= ts) {
            Payment payment = queue.poll();
            // A cancelled payment is no longer pending.
            if (pending.remove(payment.id()) == null) {
                continue;
            }
            Account account = accounts.get(payment.owner());
            if (account.balance >= payment.cents()) {
                account.balance -= payment.cents();
                account.outgoing += payment.cents();
            }
        }
    }
}
