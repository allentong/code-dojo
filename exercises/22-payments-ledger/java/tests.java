import java.util.List;
import java.util.Optional;
import java.util.OptionalLong;

public class Main extends Dojo {
    record Balance(String id, long cents) {}

    static Balance acct(String id, long cents) {
        return new Balance(id, cents);
    }

    /**
     * A ledger with these accounts, created and funded at timestamps 1, 2, 3, ...
     * Tests continue from timestamp 10.
     */
    static Ledger funded(Balance... balances) {
        var ledger = new Ledger();
        long ts = 1;
        for (Balance b : balances) {
            ledger.createAccount(ts++, b.id());
            if (b.cents() > 0) {
                ledger.deposit(ts++, b.id(), b.cents());
            }
        }
        return ledger;
    }

    static final OptionalLong NONE = OptionalLong.empty();
    static final Optional<String> NO_ID = Optional.empty();

    static OptionalLong some(long cents) {
        return OptionalLong.of(cents);
    }

    static Optional<String> id(String paymentId) {
        return Optional.of(paymentId);
    }

    public static void main(String[] args) {
        test("L1 create accounts", () -> {
            var ledger = new Ledger();
            eq("create acct-1", ledger.createAccount(1, "acct-1"), true);
            eq("create acct-2", ledger.createAccount(2, "acct-2"), true);
            eq("create acct-1 again", ledger.createAccount(3, "acct-1"), false);
        });
        test("L1 deposits return the new balance", () -> {
            var ledger = new Ledger();
            ledger.createAccount(1, "acct-1");
            eq("deposit 500", ledger.deposit(2, "acct-1", 500), some(500));
            eq("deposit 1250", ledger.deposit(3, "acct-1", 1250), some(1750));
        });
        test("L1 deposit to a missing account", () -> {
            var ledger = new Ledger();
            eq("deposit before the account exists", ledger.deposit(1, "acct-9", 100), NONE);
            eq("the deposit did not create the account", ledger.createAccount(2, "acct-9"), true);
            eq("a new account starts at 0", ledger.deposit(3, "acct-9", 100), some(100));
        });
        test("L1 transfer returns the source balance", () -> {
            var ledger = funded(acct("ada", 1000), acct("grace", 0));
            eq("ada after the transfer", ledger.transfer(10, "ada", "grace", 300), some(700));
            eq("grace received 300", ledger.deposit(11, "grace", 1), some(301));
            eq("a transfer can empty the account", ledger.transfer(12, "grace", "ada", 301), some(0));
            eq("ada received 301", ledger.deposit(13, "ada", 1), some(1002));
        });
        test("L1 transfer with insufficient funds changes nothing", () -> {
            var ledger = funded(acct("ada", 100), acct("grace", 0));
            eq("transfer 101 of 100", ledger.transfer(10, "ada", "grace", 101), NONE);
            eq("ada unchanged", ledger.deposit(11, "ada", 1), some(101));
            eq("grace unchanged", ledger.deposit(12, "grace", 1), some(1));
        });
        test("L1 transfer needs two different existing accounts", () -> {
            var ledger = funded(acct("ada", 100));
            eq("missing target", ledger.transfer(10, "ada", "linus", 10), NONE);
            eq("missing source", ledger.transfer(11, "linus", "ada", 10), NONE);
            eq("same account", ledger.transfer(12, "ada", "ada", 10), NONE);
            eq("ada unchanged", ledger.deposit(13, "ada", 1), some(101));
            eq("failed transfers create no accounts", ledger.createAccount(14, "linus"), true);
        });

        test("L2 top spenders by total outgoing", () -> {
            var ledger = funded(acct("ada", 1000), acct("grace", 1000), acct("linus", 1000));
            ledger.transfer(10, "ada", "grace", 300);
            ledger.transfer(11, "grace", "linus", 100);
            ledger.transfer(12, "ada", "linus", 50);
            ledger.transfer(13, "linus", "ada", 500);
            eq("top 3", ledger.topSpenders(14, 3), List.of("linus(500)", "ada(350)", "grace(100)"));
            eq("top 2", ledger.topSpenders(15, 2), List.of("linus(500)", "ada(350)"));
        });
        test("L2 ties go to the smaller id and idle accounts count as 0", () -> {
            var ledger = funded(acct("acct-c", 500), acct("acct-a", 0), acct("acct-b", 500), acct("acct-d", 0));
            ledger.transfer(10, "acct-c", "acct-a", 200);
            ledger.transfer(11, "acct-b", "acct-d", 200);
            eq("top 4", ledger.topSpenders(12, 4), List.of("acct-b(200)", "acct-c(200)", "acct-a(0)", "acct-d(0)"));
        });
        test("L2 n larger than the number of accounts", () -> {
            var ledger = new Ledger();
            eq("no accounts yet", ledger.topSpenders(1, 5), List.of());
            ledger.createAccount(2, "ada");
            eq("one account", ledger.topSpenders(3, 5), List.of("ada(0)"));
        });
        test("L2 deposits, incoming money and failed transfers are not spending", () -> {
            var ledger = funded(acct("ada", 1000), acct("grace", 0));
            eq("too much", ledger.transfer(10, "ada", "grace", 5000), NONE);
            eq("same account", ledger.transfer(11, "ada", "ada", 10), NONE);
            eq("grace has nothing", ledger.transfer(12, "grace", "ada", 1), NONE);
            eq("after failed transfers", ledger.topSpenders(13, 2), List.of("ada(0)", "grace(0)"));
            eq("ada pays grace", ledger.transfer(14, "ada", "grace", 400), some(600));
            eq("grace pays it back", ledger.transfer(15, "grace", "ada", 400), some(0));
            eq("after two transfers", ledger.topSpenders(16, 2), List.of("ada(400)", "grace(400)"));
        });

        test("L3 the first call with a key transfers", () -> {
            var ledger = funded(acct("ada", 1000), acct("grace", 0));
            eq("key-1", ledger.transferOnce(10, "key-1", "ada", "grace", 300), some(700));
            eq("key-2 with the same arguments", ledger.transferOnce(11, "key-2", "ada", "grace", 300), some(400));
            eq("grace received both", ledger.deposit(12, "grace", 1), some(601));
        });
        test("L3 a retry returns the stored result and moves nothing", () -> {
            var ledger = funded(acct("ada", 1000), acct("grace", 0));
            eq("first call", ledger.transferOnce(10, "key-1", "ada", "grace", 300), some(700));
            eq("deposit 50", ledger.deposit(11, "ada", 50), some(750));
            eq("retry returns the stored balance", ledger.transferOnce(12, "key-1", "ada", "grace", 300), some(700));
            eq("second retry", ledger.transferOnce(13, "key-1", "ada", "grace", 300), some(700));
            eq("ada paid once", ledger.deposit(14, "ada", 1), some(751));
            eq("grace received once", ledger.deposit(15, "grace", 1), some(301));
            eq("top spender", ledger.topSpenders(16, 1), List.of("ada(300)"));
        });
        test("L3 a reused key with different arguments returns none", () -> {
            var ledger = funded(acct("ada", 1000), acct("grace", 0), acct("linus", 0));
            eq("first call", ledger.transferOnce(10, "key-1", "ada", "grace", 300), some(700));
            eq("different amount", ledger.transferOnce(11, "key-1", "ada", "grace", 301), NONE);
            eq("different target", ledger.transferOnce(12, "key-1", "ada", "linus", 300), NONE);
            eq("different source", ledger.transferOnce(13, "key-1", "grace", "ada", 300), NONE);
            eq("nothing moved", ledger.deposit(14, "ada", 1), some(701));
            eq("the original call still replays", ledger.transferOnce(15, "key-1", "ada", "grace", 300), some(700));
        });
        test("L3 failed transfers are stored too", () -> {
            var ledger = funded(acct("ada", 100), acct("grace", 0));
            eq("insufficient funds", ledger.transferOnce(10, "key-1", "ada", "grace", 500), NONE);
            eq("deposit 1000", ledger.deposit(11, "ada", 1000), some(1100));
            eq("retry of a failed key", ledger.transferOnce(12, "key-1", "ada", "grace", 500), NONE);
            eq("a new key can succeed", ledger.transferOnce(13, "key-2", "ada", "grace", 500), some(600));
        });
        test("L3 keys don't affect plain transfers", () -> {
            var ledger = funded(acct("ada", 500));
            eq("grace doesn't exist yet", ledger.transferOnce(10, "key-1", "ada", "grace", 100), NONE);
            eq("create grace", ledger.createAccount(11, "grace"), true);
            eq("key-1 stays failed", ledger.transferOnce(12, "key-1", "ada", "grace", 100), NONE);
            eq("plain transfer", ledger.transfer(13, "ada", "grace", 100), some(400));
            eq("plain transfers never replay", ledger.transfer(14, "ada", "grace", 100), some(300));
        });

        test("L4 payment ids count up across accounts", () -> {
            var ledger = funded(acct("ada", 1000), acct("grace", 1000));
            eq("ada", ledger.schedulePayment(10, "ada", 100, 50), id("payment1"));
            eq("grace", ledger.schedulePayment(11, "grace", 100, 50), id("payment2"));
            eq("missing account", ledger.schedulePayment(12, "linus", 100, 50), NO_ID);
            eq("a failed call uses no id", ledger.schedulePayment(13, "ada", 100, 50), id("payment3"));
        });
        test("L4 a payment runs once its time comes", () -> {
            var ledger = funded(acct("ada", 1000));
            eq("due at 15", ledger.schedulePayment(10, "ada", 300, 5), id("payment1"));
            eq("not due yet", ledger.deposit(14, "ada", 1), some(1001));
            eq("ran before topSpenders at 15", ledger.topSpenders(15, 1), List.of("ada(300)"));
            eq("ran exactly once", ledger.deposit(16, "ada", 1), some(702));
        });
        test("L4 funds are checked when the payment runs", () -> {
            var ledger = funded(acct("ada", 0));
            eq("due at 20, balance 0", ledger.schedulePayment(10, "ada", 500, 10), id("payment1"));
            eq("scheduling holds nothing back", ledger.deposit(11, "ada", 800), some(800));
            eq("ran at 20", ledger.deposit(20, "ada", 1), some(301));
        });
        test("L4 due payments run by due time, then by creation", () -> {
            var ledger = funded(acct("ada", 100));
            eq("due at 30", ledger.schedulePayment(10, "ada", 60, 20), id("payment1"));
            eq("due at 25", ledger.schedulePayment(11, "ada", 50, 14), id("payment2"));
            // At 40 both are due. payment2 runs first and leaves 50, too little for payment1.
            eq("after the first pair", ledger.deposit(40, "ada", 1), some(51));
            eq("due at 50", ledger.schedulePayment(41, "ada", 30, 9), id("payment3"));
            eq("also due at 50", ledger.schedulePayment(42, "ada", 40, 8), id("payment4"));
            // Same due time: payment3 was created first, runs, and leaves 21 for payment4.
            eq("after the second pair", ledger.deposit(60, "ada", 1), some(22));
            eq("top spender", ledger.topSpenders(61, 1), List.of("ada(80)"));
        });
        test("L4 a payment the balance can't cover is dropped", () -> {
            var ledger = funded(acct("ada", 100));
            eq("due at 20", ledger.schedulePayment(10, "ada", 500, 10), id("payment1"));
            eq("skipped at 20", ledger.deposit(20, "ada", 1), some(101));
            eq("deposit 1000", ledger.deposit(21, "ada", 1000), some(1101));
            eq("never retried", ledger.deposit(40, "ada", 1), some(1102));
            eq("nothing left to cancel", ledger.cancelPayment(41, "ada", "payment1"), false);
            eq("top spender", ledger.topSpenders(42, 1), List.of("ada(0)"));
        });
        test("L4 cancel a pending payment", () -> {
            var ledger = funded(acct("ada", 1000), acct("grace", 0));
            eq("due at 20", ledger.schedulePayment(10, "ada", 300, 10), id("payment1"));
            eq("another account's payment", ledger.cancelPayment(11, "grace", "payment1"), false);
            eq("unknown id", ledger.cancelPayment(12, "ada", "payment9"), false);
            eq("cancel", ledger.cancelPayment(13, "ada", "payment1"), true);
            eq("already cancelled", ledger.cancelPayment(14, "ada", "payment1"), false);
            eq("a cancelled payment never runs", ledger.deposit(30, "ada", 1), some(1001));
        });
        test("L4 payments run before the operation at their timestamp", () -> {
            var ledger = funded(acct("ada", 1000), acct("grace", 100));
            eq("due at 20", ledger.schedulePayment(10, "ada", 300, 10), id("payment1"));
            eq("it already ran at 20", ledger.cancelPayment(20, "ada", "payment1"), false);
            eq("due at 30", ledger.schedulePayment(21, "grace", 80, 9), id("payment2"));
            eq("the payment left grace 20", ledger.transfer(30, "grace", "ada", 50), NONE);
            eq("grace sends the rest", ledger.transferOnce(31, "key-1", "grace", "ada", 20), some(0));
            eq("top spenders", ledger.topSpenders(32, 2), List.of("ada(300)", "grace(100)"));
        });

        // 50,000 payments scheduled ahead, then 50,000 mixed calls, from a seeded generator.
        test("L4 100,000 operations with up to 43,000 pending payments", () -> {
            final int accounts = 1000;
            final int ahead = 50_000;
            final int mixed = 50_000;
            // successful calls, checksum of returned balances
            long[] totals = new long[2];
            List<?>[] top = new List<?>[1];
            within(3000, "100,000 operations", () -> {
                var ledger = new Ledger();
                long ts = 0;
                for (int n = 0; n < accounts; n++) {
                    ledger.createAccount(++ts, "acct-" + n);
                    ledger.deposit(++ts, "acct-" + n, 1000);
                }
                long state = 1;
                String lastPayment = "";
                String lastOwner = "";
                for (int i = 0; i < ahead + mixed; i++) {
                    state = state * 48271 % 2147483647;
                    ts++;
                    String a = "acct-" + state % accounts;
                    String b = "acct-" + state / accounts % accounts;
                    long cents = state / 1_000_000 % 1000 + 1;
                    int kind = i < ahead ? 0 : i % 5;
                    OptionalLong r = NONE;
                    switch (kind) {
                        case 1 -> r = ledger.transfer(ts, a, b, cents);
                        case 2 -> r = ledger.transferOnce(ts, "key-" + state % 10_000, a, b, cents);
                        case 3 -> {
                            if (ledger.cancelPayment(ts, lastOwner, lastPayment)) {
                                totals[0]++;
                            }
                        }
                        case 4 -> r = ledger.deposit(ts, a, cents);
                        default -> {
                            Optional<String> id = ledger.schedulePayment(ts, a, cents, 1 + state % 200_000);
                            if (id.isPresent()) {
                                lastPayment = id.get();
                                lastOwner = a;
                            }
                        }
                    }
                    if (r.isPresent()) {
                        totals[0]++;
                        totals[1] = (totals[1] + r.getAsLong()) % 1_000_000_007;
                    }
                }
                top[0] = ledger.topSpenders(ts + 1, 3);
            });
            eq("successful calls", totals[0], 30752L);
            eq("checksum of returned balances", totals[1], 27967944L);
            eq("top spenders", top[0], List.of("acct-551(16068)", "acct-144(14783)", "acct-960(14277)"));
        });

        runTests();
    }
}
