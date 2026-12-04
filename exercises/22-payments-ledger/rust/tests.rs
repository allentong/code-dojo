mod dojo;
mod solution;

use dojo::*;
use solution::*;

/// A ledger with these accounts, created and funded at timestamps 1, 2, 3, ...
/// Tests continue from timestamp 10.
fn funded(balances: &[(&str, i64)]) -> Ledger {
    let mut ledger = Ledger::new();
    let mut ts = 1;
    for &(id, cents) in balances {
        ledger.create_account(ts, id);
        ts += 1;
        if cents > 0 {
            ledger.deposit(ts, id, cents);
            ts += 1;
        }
    }
    ledger
}

fn some_id(id: &str) -> Option<String> {
    Some(id.to_string())
}

fn names(items: &[&str]) -> Vec<String> {
    items.iter().map(|s| s.to_string()).collect()
}

fn main() {
    let mut t = Suite::new();

    t.test("L1 create accounts", || {
        let mut ledger = Ledger::new();
        eq_msg("create acct-1", ledger.create_account(1, "acct-1"), true);
        eq_msg("create acct-2", ledger.create_account(2, "acct-2"), true);
        eq_msg("create acct-1 again", ledger.create_account(3, "acct-1"), false);
    });
    t.test("L1 deposits return the new balance", || {
        let mut ledger = Ledger::new();
        ledger.create_account(1, "acct-1");
        eq_msg("deposit 500", ledger.deposit(2, "acct-1", 500), Some(500));
        eq_msg("deposit 1250", ledger.deposit(3, "acct-1", 1250), Some(1750));
    });
    t.test("L1 deposit to a missing account", || {
        let mut ledger = Ledger::new();
        eq_msg("deposit before the account exists", ledger.deposit(1, "acct-9", 100), None);
        eq_msg("the deposit did not create the account", ledger.create_account(2, "acct-9"), true);
        eq_msg("a new account starts at 0", ledger.deposit(3, "acct-9", 100), Some(100));
    });
    t.test("L1 transfer returns the source balance", || {
        let mut ledger = funded(&[("ada", 1000), ("grace", 0)]);
        eq_msg("ada after the transfer", ledger.transfer(10, "ada", "grace", 300), Some(700));
        eq_msg("grace received 300", ledger.deposit(11, "grace", 1), Some(301));
        eq_msg("a transfer can empty the account", ledger.transfer(12, "grace", "ada", 301), Some(0));
        eq_msg("ada received 301", ledger.deposit(13, "ada", 1), Some(1002));
    });
    t.test("L1 transfer with insufficient funds changes nothing", || {
        let mut ledger = funded(&[("ada", 100), ("grace", 0)]);
        eq_msg("transfer 101 of 100", ledger.transfer(10, "ada", "grace", 101), None);
        eq_msg("ada unchanged", ledger.deposit(11, "ada", 1), Some(101));
        eq_msg("grace unchanged", ledger.deposit(12, "grace", 1), Some(1));
    });
    t.test("L1 transfer needs two different existing accounts", || {
        let mut ledger = funded(&[("ada", 100)]);
        eq_msg("missing target", ledger.transfer(10, "ada", "linus", 10), None);
        eq_msg("missing source", ledger.transfer(11, "linus", "ada", 10), None);
        eq_msg("same account", ledger.transfer(12, "ada", "ada", 10), None);
        eq_msg("ada unchanged", ledger.deposit(13, "ada", 1), Some(101));
        eq_msg("failed transfers create no accounts", ledger.create_account(14, "linus"), true);
    });

    t.test("L2 top spenders by total outgoing", || {
        let mut ledger = funded(&[("ada", 1000), ("grace", 1000), ("linus", 1000)]);
        ledger.transfer(10, "ada", "grace", 300);
        ledger.transfer(11, "grace", "linus", 100);
        ledger.transfer(12, "ada", "linus", 50);
        ledger.transfer(13, "linus", "ada", 500);
        eq_msg("top 3", ledger.top_spenders(14, 3), names(&["linus(500)", "ada(350)", "grace(100)"]));
        eq_msg("top 2", ledger.top_spenders(15, 2), names(&["linus(500)", "ada(350)"]));
    });
    t.test("L2 ties go to the smaller id and idle accounts count as 0", || {
        let mut ledger = funded(&[("acct-c", 500), ("acct-a", 0), ("acct-b", 500), ("acct-d", 0)]);
        ledger.transfer(10, "acct-c", "acct-a", 200);
        ledger.transfer(11, "acct-b", "acct-d", 200);
        eq_msg("top 4", ledger.top_spenders(12, 4), names(&["acct-b(200)", "acct-c(200)", "acct-a(0)", "acct-d(0)"]));
    });
    t.test("L2 n larger than the number of accounts", || {
        let mut ledger = Ledger::new();
        eq_msg("no accounts yet", ledger.top_spenders(1, 5), names(&[]));
        ledger.create_account(2, "ada");
        eq_msg("one account", ledger.top_spenders(3, 5), names(&["ada(0)"]));
    });
    t.test("L2 deposits, incoming money and failed transfers are not spending", || {
        let mut ledger = funded(&[("ada", 1000), ("grace", 0)]);
        eq_msg("too much", ledger.transfer(10, "ada", "grace", 5000), None);
        eq_msg("same account", ledger.transfer(11, "ada", "ada", 10), None);
        eq_msg("grace has nothing", ledger.transfer(12, "grace", "ada", 1), None);
        eq_msg("after failed transfers", ledger.top_spenders(13, 2), names(&["ada(0)", "grace(0)"]));
        eq_msg("ada pays grace", ledger.transfer(14, "ada", "grace", 400), Some(600));
        eq_msg("grace pays it back", ledger.transfer(15, "grace", "ada", 400), Some(0));
        eq_msg("after two transfers", ledger.top_spenders(16, 2), names(&["ada(400)", "grace(400)"]));
    });

    t.test("L3 the first call with a key transfers", || {
        let mut ledger = funded(&[("ada", 1000), ("grace", 0)]);
        eq_msg("key-1", ledger.transfer_once(10, "key-1", "ada", "grace", 300), Some(700));
        eq_msg("key-2 with the same arguments", ledger.transfer_once(11, "key-2", "ada", "grace", 300), Some(400));
        eq_msg("grace received both", ledger.deposit(12, "grace", 1), Some(601));
    });
    t.test("L3 a retry returns the stored result and moves nothing", || {
        let mut ledger = funded(&[("ada", 1000), ("grace", 0)]);
        eq_msg("first call", ledger.transfer_once(10, "key-1", "ada", "grace", 300), Some(700));
        eq_msg("deposit 50", ledger.deposit(11, "ada", 50), Some(750));
        eq_msg("retry returns the stored balance", ledger.transfer_once(12, "key-1", "ada", "grace", 300), Some(700));
        eq_msg("second retry", ledger.transfer_once(13, "key-1", "ada", "grace", 300), Some(700));
        eq_msg("ada paid once", ledger.deposit(14, "ada", 1), Some(751));
        eq_msg("grace received once", ledger.deposit(15, "grace", 1), Some(301));
        eq_msg("top spender", ledger.top_spenders(16, 1), names(&["ada(300)"]));
    });
    t.test("L3 a reused key with different arguments returns none", || {
        let mut ledger = funded(&[("ada", 1000), ("grace", 0), ("linus", 0)]);
        eq_msg("first call", ledger.transfer_once(10, "key-1", "ada", "grace", 300), Some(700));
        eq_msg("different amount", ledger.transfer_once(11, "key-1", "ada", "grace", 301), None);
        eq_msg("different target", ledger.transfer_once(12, "key-1", "ada", "linus", 300), None);
        eq_msg("different source", ledger.transfer_once(13, "key-1", "grace", "ada", 300), None);
        eq_msg("nothing moved", ledger.deposit(14, "ada", 1), Some(701));
        eq_msg("the original call still replays", ledger.transfer_once(15, "key-1", "ada", "grace", 300), Some(700));
    });
    t.test("L3 failed transfers are stored too", || {
        let mut ledger = funded(&[("ada", 100), ("grace", 0)]);
        eq_msg("insufficient funds", ledger.transfer_once(10, "key-1", "ada", "grace", 500), None);
        eq_msg("deposit 1000", ledger.deposit(11, "ada", 1000), Some(1100));
        eq_msg("retry of a failed key", ledger.transfer_once(12, "key-1", "ada", "grace", 500), None);
        eq_msg("a new key can succeed", ledger.transfer_once(13, "key-2", "ada", "grace", 500), Some(600));
    });
    t.test("L3 keys don't affect plain transfers", || {
        let mut ledger = funded(&[("ada", 500)]);
        eq_msg("grace doesn't exist yet", ledger.transfer_once(10, "key-1", "ada", "grace", 100), None);
        eq_msg("create grace", ledger.create_account(11, "grace"), true);
        eq_msg("key-1 stays failed", ledger.transfer_once(12, "key-1", "ada", "grace", 100), None);
        eq_msg("plain transfer", ledger.transfer(13, "ada", "grace", 100), Some(400));
        eq_msg("plain transfers never replay", ledger.transfer(14, "ada", "grace", 100), Some(300));
    });

    t.test("L4 payment ids count up across accounts", || {
        let mut ledger = funded(&[("ada", 1000), ("grace", 1000)]);
        eq_msg("ada", ledger.schedule_payment(10, "ada", 100, 50), some_id("payment1"));
        eq_msg("grace", ledger.schedule_payment(11, "grace", 100, 50), some_id("payment2"));
        eq_msg("missing account", ledger.schedule_payment(12, "linus", 100, 50), None);
        eq_msg("a failed call uses no id", ledger.schedule_payment(13, "ada", 100, 50), some_id("payment3"));
    });
    t.test("L4 a payment runs once its time comes", || {
        let mut ledger = funded(&[("ada", 1000)]);
        eq_msg("due at 15", ledger.schedule_payment(10, "ada", 300, 5), some_id("payment1"));
        eq_msg("not due yet", ledger.deposit(14, "ada", 1), Some(1001));
        eq_msg("ran before top_spenders at 15", ledger.top_spenders(15, 1), names(&["ada(300)"]));
        eq_msg("ran exactly once", ledger.deposit(16, "ada", 1), Some(702));
    });
    t.test("L4 funds are checked when the payment runs", || {
        let mut ledger = funded(&[("ada", 0)]);
        eq_msg("due at 20, balance 0", ledger.schedule_payment(10, "ada", 500, 10), some_id("payment1"));
        eq_msg("scheduling holds nothing back", ledger.deposit(11, "ada", 800), Some(800));
        eq_msg("ran at 20", ledger.deposit(20, "ada", 1), Some(301));
    });
    t.test("L4 due payments run by due time, then by creation", || {
        let mut ledger = funded(&[("ada", 100)]);
        eq_msg("due at 30", ledger.schedule_payment(10, "ada", 60, 20), some_id("payment1"));
        eq_msg("due at 25", ledger.schedule_payment(11, "ada", 50, 14), some_id("payment2"));
        // At 40 both are due. payment2 runs first and leaves 50, too little for payment1.
        eq_msg("after the first pair", ledger.deposit(40, "ada", 1), Some(51));
        eq_msg("due at 50", ledger.schedule_payment(41, "ada", 30, 9), some_id("payment3"));
        eq_msg("also due at 50", ledger.schedule_payment(42, "ada", 40, 8), some_id("payment4"));
        // Same due time: payment3 was created first, runs, and leaves 21 for payment4.
        eq_msg("after the second pair", ledger.deposit(60, "ada", 1), Some(22));
        eq_msg("top spender", ledger.top_spenders(61, 1), names(&["ada(80)"]));
    });
    t.test("L4 a payment the balance can't cover is dropped", || {
        let mut ledger = funded(&[("ada", 100)]);
        eq_msg("due at 20", ledger.schedule_payment(10, "ada", 500, 10), some_id("payment1"));
        eq_msg("skipped at 20", ledger.deposit(20, "ada", 1), Some(101));
        eq_msg("deposit 1000", ledger.deposit(21, "ada", 1000), Some(1101));
        eq_msg("never retried", ledger.deposit(40, "ada", 1), Some(1102));
        eq_msg("nothing left to cancel", ledger.cancel_payment(41, "ada", "payment1"), false);
        eq_msg("top spender", ledger.top_spenders(42, 1), names(&["ada(0)"]));
    });
    t.test("L4 cancel a pending payment", || {
        let mut ledger = funded(&[("ada", 1000), ("grace", 0)]);
        eq_msg("due at 20", ledger.schedule_payment(10, "ada", 300, 10), some_id("payment1"));
        eq_msg("another account's payment", ledger.cancel_payment(11, "grace", "payment1"), false);
        eq_msg("unknown id", ledger.cancel_payment(12, "ada", "payment9"), false);
        eq_msg("cancel", ledger.cancel_payment(13, "ada", "payment1"), true);
        eq_msg("already cancelled", ledger.cancel_payment(14, "ada", "payment1"), false);
        eq_msg("a cancelled payment never runs", ledger.deposit(30, "ada", 1), Some(1001));
    });
    t.test("L4 payments run before the operation at their timestamp", || {
        let mut ledger = funded(&[("ada", 1000), ("grace", 100)]);
        eq_msg("due at 20", ledger.schedule_payment(10, "ada", 300, 10), some_id("payment1"));
        eq_msg("it already ran at 20", ledger.cancel_payment(20, "ada", "payment1"), false);
        eq_msg("due at 30", ledger.schedule_payment(21, "grace", 80, 9), some_id("payment2"));
        eq_msg("the payment left grace 20", ledger.transfer(30, "grace", "ada", 50), None);
        eq_msg("grace sends the rest", ledger.transfer_once(31, "key-1", "grace", "ada", 20), Some(0));
        eq_msg("top spenders", ledger.top_spenders(32, 2), names(&["ada(300)", "grace(100)"]));
    });

    // 50,000 payments scheduled ahead, then 50,000 mixed calls, from a seeded generator.
    t.test("L4 100,000 operations with up to 43,000 pending payments", || {
        const ACCOUNTS: i64 = 1000;
        const AHEAD: usize = 50_000;
        const MIXED: usize = 50_000;
        let name = |n: i64| format!("acct-{n}");
        let (successes, checksum, top) = within(3000, "100,000 operations", || {
            let mut ledger = Ledger::new();
            let mut ts = 0;
            for n in 0..ACCOUNTS {
                ts += 1;
                ledger.create_account(ts, &name(n));
                ts += 1;
                ledger.deposit(ts, &name(n), 1000);
            }
            let (mut state, mut successes, mut checksum) = (1i64, 0i64, 0i64);
            let (mut last_payment, mut last_owner) = (String::new(), String::new());
            for i in 0..AHEAD + MIXED {
                state = state * 48_271 % 2_147_483_647;
                ts += 1;
                let a = name(state % ACCOUNTS);
                let b = name(state / ACCOUNTS % ACCOUNTS);
                let cents = state / 1_000_000 % 1000 + 1;
                let kind = if i < AHEAD { 0 } else { i % 5 };
                let r = match kind {
                    1 => ledger.transfer(ts, &a, &b, cents),
                    2 => ledger.transfer_once(ts, &format!("key-{}", state % 10_000), &a, &b, cents),
                    3 => {
                        if ledger.cancel_payment(ts, &last_owner, &last_payment) {
                            successes += 1;
                        }
                        None
                    }
                    4 => ledger.deposit(ts, &a, cents),
                    _ => {
                        if let Some(id) = ledger.schedule_payment(ts, &a, cents, 1 + state % 200_000) {
                            last_payment = id;
                            last_owner = a;
                        }
                        None
                    }
                };
                if let Some(r) = r {
                    successes += 1;
                    checksum = (checksum + r) % 1_000_000_007;
                }
            }
            (successes, checksum, ledger.top_spenders(ts + 1, 3))
        });
        eq_msg("successful calls", successes, 30752);
        eq_msg("checksum of returned balances", checksum, 27967944);
        eq_msg("top spenders", top, names(&["acct-551(16068)", "acct-144(14783)", "acct-960(14277)"]));
    });

    t.run();
}
