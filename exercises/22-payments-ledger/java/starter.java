import java.util.List;
import java.util.Optional;
import java.util.OptionalLong;

/**
 * A ledger of account balances in integer cents. Every method gets a
 * timestamp ts, and timestamps strictly increase from call to call.
 */
final class Ledger {
    // TODO: add your fields

    /** Creates a ledger with no accounts. */
    Ledger() {
        throw new UnsupportedOperationException("TODO: implement Ledger");
    }

    // Level 1

    /** Opens an account with balance 0. False if id already exists. */
    boolean createAccount(long ts, String id) {
        throw new UnsupportedOperationException("TODO: implement createAccount");
    }

    /** Adds cents and returns the new balance, or empty if the account is missing. */
    OptionalLong deposit(long ts, String id, long cents) {
        throw new UnsupportedOperationException("TODO: implement deposit");
    }

    /**
     * Moves cents from one account to another and returns the source balance.
     * Empty, with nothing changed, if either account is missing, from equals
     * to, or the source holds less than cents.
     */
    OptionalLong transfer(long ts, String from, String to, long cents) {
        throw new UnsupportedOperationException("TODO: implement transfer");
    }

    // Level 2

    /** Up to n accounts as "id(total)", by total outgoing descending, then by id. */
    List<String> topSpenders(long ts, int n) {
        throw new UnsupportedOperationException("TODO: implement topSpenders");
    }

    // Level 3

    /**
     * transfer, but a repeated key replays the stored result instead of moving
     * money again. The same key with different arguments is empty.
     */
    OptionalLong transferOnce(long ts, String key, String from, String to, long cents) {
        throw new UnsupportedOperationException("TODO: implement transferOnce");
    }

    // Level 4

    /**
     * Schedules cents to leave account id at ts + delay. Returns "payment1",
     * "payment2", ..., or empty if the account is missing.
     */
    Optional<String> schedulePayment(long ts, String id, long cents, long delay) {
        throw new UnsupportedOperationException("TODO: implement schedulePayment");
    }

    /**
     * Cancels a pending payment owned by id. False if the payment is unknown,
     * already ran or was dropped, or belongs to another account.
     */
    boolean cancelPayment(long ts, String id, String paymentId) {
        throw new UnsupportedOperationException("TODO: implement cancelPayment");
    }
}
