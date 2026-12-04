from dojo import eq, run_tests, test, within
from solution import Ledger


def funded(*balances: tuple[str, int]) -> Ledger:
    """A ledger with these accounts, created and funded at timestamps 1, 2, 3, ...
    Tests continue from timestamp 10."""
    ledger = Ledger()
    ts = 1
    for account_id, cents in balances:
        ledger.create_account(ts, account_id)
        ts += 1
        if cents > 0:
            ledger.deposit(ts, account_id, cents)
            ts += 1
    return ledger


def create_accounts() -> None:
    ledger = Ledger()
    eq(ledger.create_account(1, "acct-1"), True, "create acct-1")
    eq(ledger.create_account(2, "acct-2"), True, "create acct-2")
    eq(ledger.create_account(3, "acct-1"), False, "create acct-1 again")


def deposits() -> None:
    ledger = Ledger()
    ledger.create_account(1, "acct-1")
    eq(ledger.deposit(2, "acct-1", 500), 500, "deposit 500")
    eq(ledger.deposit(3, "acct-1", 1250), 1750, "deposit 1250")


def deposit_missing() -> None:
    ledger = Ledger()
    eq(ledger.deposit(1, "acct-9", 100), None, "deposit before the account exists")
    eq(ledger.create_account(2, "acct-9"), True, "the deposit did not create the account")
    eq(ledger.deposit(3, "acct-9", 100), 100, "a new account starts at 0")


def transfer_balance() -> None:
    ledger = funded(("ada", 1000), ("grace", 0))
    eq(ledger.transfer(10, "ada", "grace", 300), 700, "ada after the transfer")
    eq(ledger.deposit(11, "grace", 1), 301, "grace received 300")
    eq(ledger.transfer(12, "grace", "ada", 301), 0, "a transfer can empty the account")
    eq(ledger.deposit(13, "ada", 1), 1002, "ada received 301")


def transfer_insufficient() -> None:
    ledger = funded(("ada", 100), ("grace", 0))
    eq(ledger.transfer(10, "ada", "grace", 101), None, "transfer 101 of 100")
    eq(ledger.deposit(11, "ada", 1), 101, "ada unchanged")
    eq(ledger.deposit(12, "grace", 1), 1, "grace unchanged")


def transfer_accounts() -> None:
    ledger = funded(("ada", 100))
    eq(ledger.transfer(10, "ada", "linus", 10), None, "missing target")
    eq(ledger.transfer(11, "linus", "ada", 10), None, "missing source")
    eq(ledger.transfer(12, "ada", "ada", 10), None, "same account")
    eq(ledger.deposit(13, "ada", 1), 101, "ada unchanged")
    eq(ledger.create_account(14, "linus"), True, "failed transfers create no accounts")


def top_spenders() -> None:
    ledger = funded(("ada", 1000), ("grace", 1000), ("linus", 1000))
    ledger.transfer(10, "ada", "grace", 300)
    ledger.transfer(11, "grace", "linus", 100)
    ledger.transfer(12, "ada", "linus", 50)
    ledger.transfer(13, "linus", "ada", 500)
    eq(ledger.top_spenders(14, 3), ["linus(500)", "ada(350)", "grace(100)"], "top 3")
    eq(ledger.top_spenders(15, 2), ["linus(500)", "ada(350)"], "top 2")


def top_spenders_ties() -> None:
    ledger = funded(("acct-c", 500), ("acct-a", 0), ("acct-b", 500), ("acct-d", 0))
    ledger.transfer(10, "acct-c", "acct-a", 200)
    ledger.transfer(11, "acct-b", "acct-d", 200)
    eq(ledger.top_spenders(12, 4), ["acct-b(200)", "acct-c(200)", "acct-a(0)", "acct-d(0)"], "top 4")


def top_spenders_large_n() -> None:
    ledger = Ledger()
    eq(ledger.top_spenders(1, 5), [], "no accounts yet")
    ledger.create_account(2, "ada")
    eq(ledger.top_spenders(3, 5), ["ada(0)"], "one account")


def not_spending() -> None:
    ledger = funded(("ada", 1000), ("grace", 0))
    eq(ledger.transfer(10, "ada", "grace", 5000), None, "too much")
    eq(ledger.transfer(11, "ada", "ada", 10), None, "same account")
    eq(ledger.transfer(12, "grace", "ada", 1), None, "grace has nothing")
    eq(ledger.top_spenders(13, 2), ["ada(0)", "grace(0)"], "after failed transfers")
    eq(ledger.transfer(14, "ada", "grace", 400), 600, "ada pays grace")
    eq(ledger.transfer(15, "grace", "ada", 400), 0, "grace pays it back")
    eq(ledger.top_spenders(16, 2), ["ada(400)", "grace(400)"], "after two transfers")


def first_call_transfers() -> None:
    ledger = funded(("ada", 1000), ("grace", 0))
    eq(ledger.transfer_once(10, "key-1", "ada", "grace", 300), 700, "key-1")
    eq(ledger.transfer_once(11, "key-2", "ada", "grace", 300), 400, "key-2 with the same arguments")
    eq(ledger.deposit(12, "grace", 1), 601, "grace received both")


def retry_replays() -> None:
    ledger = funded(("ada", 1000), ("grace", 0))
    eq(ledger.transfer_once(10, "key-1", "ada", "grace", 300), 700, "first call")
    eq(ledger.deposit(11, "ada", 50), 750, "deposit 50")
    eq(ledger.transfer_once(12, "key-1", "ada", "grace", 300), 700, "retry returns the stored balance")
    eq(ledger.transfer_once(13, "key-1", "ada", "grace", 300), 700, "second retry")
    eq(ledger.deposit(14, "ada", 1), 751, "ada paid once")
    eq(ledger.deposit(15, "grace", 1), 301, "grace received once")
    eq(ledger.top_spenders(16, 1), ["ada(300)"], "top spender")


def reused_key() -> None:
    ledger = funded(("ada", 1000), ("grace", 0), ("linus", 0))
    eq(ledger.transfer_once(10, "key-1", "ada", "grace", 300), 700, "first call")
    eq(ledger.transfer_once(11, "key-1", "ada", "grace", 301), None, "different amount")
    eq(ledger.transfer_once(12, "key-1", "ada", "linus", 300), None, "different target")
    eq(ledger.transfer_once(13, "key-1", "grace", "ada", 300), None, "different source")
    eq(ledger.deposit(14, "ada", 1), 701, "nothing moved")
    eq(ledger.transfer_once(15, "key-1", "ada", "grace", 300), 700, "the original call still replays")


def failures_stored() -> None:
    ledger = funded(("ada", 100), ("grace", 0))
    eq(ledger.transfer_once(10, "key-1", "ada", "grace", 500), None, "insufficient funds")
    eq(ledger.deposit(11, "ada", 1000), 1100, "deposit 1000")
    eq(ledger.transfer_once(12, "key-1", "ada", "grace", 500), None, "retry of a failed key")
    eq(ledger.transfer_once(13, "key-2", "ada", "grace", 500), 600, "a new key can succeed")


def keys_and_plain_transfers() -> None:
    ledger = funded(("ada", 500))
    eq(ledger.transfer_once(10, "key-1", "ada", "grace", 100), None, "grace doesn't exist yet")
    eq(ledger.create_account(11, "grace"), True, "create grace")
    eq(ledger.transfer_once(12, "key-1", "ada", "grace", 100), None, "key-1 stays failed")
    eq(ledger.transfer(13, "ada", "grace", 100), 400, "plain transfer")
    eq(ledger.transfer(14, "ada", "grace", 100), 300, "plain transfers never replay")


def payment_ids() -> None:
    ledger = funded(("ada", 1000), ("grace", 1000))
    eq(ledger.schedule_payment(10, "ada", 100, 50), "payment1", "ada")
    eq(ledger.schedule_payment(11, "grace", 100, 50), "payment2", "grace")
    eq(ledger.schedule_payment(12, "linus", 100, 50), None, "missing account")
    eq(ledger.schedule_payment(13, "ada", 100, 50), "payment3", "a failed call uses no id")


def payment_runs() -> None:
    ledger = funded(("ada", 1000))
    eq(ledger.schedule_payment(10, "ada", 300, 5), "payment1", "due at 15")
    eq(ledger.deposit(14, "ada", 1), 1001, "not due yet")
    eq(ledger.top_spenders(15, 1), ["ada(300)"], "ran before top_spenders at 15")
    eq(ledger.deposit(16, "ada", 1), 702, "ran exactly once")


def funds_checked_at_run_time() -> None:
    ledger = funded(("ada", 0))
    eq(ledger.schedule_payment(10, "ada", 500, 10), "payment1", "due at 20, balance 0")
    eq(ledger.deposit(11, "ada", 800), 800, "scheduling holds nothing back")
    eq(ledger.deposit(20, "ada", 1), 301, "ran at 20")


def due_order() -> None:
    ledger = funded(("ada", 100))
    eq(ledger.schedule_payment(10, "ada", 60, 20), "payment1", "due at 30")
    eq(ledger.schedule_payment(11, "ada", 50, 14), "payment2", "due at 25")
    # At 40 both are due. payment2 runs first and leaves 50, too little for payment1.
    eq(ledger.deposit(40, "ada", 1), 51, "after the first pair")
    eq(ledger.schedule_payment(41, "ada", 30, 9), "payment3", "due at 50")
    eq(ledger.schedule_payment(42, "ada", 40, 8), "payment4", "also due at 50")
    # Same due time: payment3 was created first, runs, and leaves 21 for payment4.
    eq(ledger.deposit(60, "ada", 1), 22, "after the second pair")
    eq(ledger.top_spenders(61, 1), ["ada(80)"], "top spender")


def payment_dropped() -> None:
    ledger = funded(("ada", 100))
    eq(ledger.schedule_payment(10, "ada", 500, 10), "payment1", "due at 20")
    eq(ledger.deposit(20, "ada", 1), 101, "skipped at 20")
    eq(ledger.deposit(21, "ada", 1000), 1101, "deposit 1000")
    eq(ledger.deposit(40, "ada", 1), 1102, "never retried")
    eq(ledger.cancel_payment(41, "ada", "payment1"), False, "nothing left to cancel")
    eq(ledger.top_spenders(42, 1), ["ada(0)"], "top spender")


def cancel_pending() -> None:
    ledger = funded(("ada", 1000), ("grace", 0))
    eq(ledger.schedule_payment(10, "ada", 300, 10), "payment1", "due at 20")
    eq(ledger.cancel_payment(11, "grace", "payment1"), False, "another account's payment")
    eq(ledger.cancel_payment(12, "ada", "payment9"), False, "unknown id")
    eq(ledger.cancel_payment(13, "ada", "payment1"), True, "cancel")
    eq(ledger.cancel_payment(14, "ada", "payment1"), False, "already cancelled")
    eq(ledger.deposit(30, "ada", 1), 1001, "a cancelled payment never runs")


def payments_run_first() -> None:
    ledger = funded(("ada", 1000), ("grace", 100))
    eq(ledger.schedule_payment(10, "ada", 300, 10), "payment1", "due at 20")
    eq(ledger.cancel_payment(20, "ada", "payment1"), False, "it already ran at 20")
    eq(ledger.schedule_payment(21, "grace", 80, 9), "payment2", "due at 30")
    eq(ledger.transfer(30, "grace", "ada", 50), None, "the payment left grace 20")
    eq(ledger.transfer_once(31, "key-1", "grace", "ada", 20), 0, "grace sends the rest")
    eq(ledger.top_spenders(32, 2), ["ada(300)", "grace(100)"], "top spenders")


ACCOUNTS = 1000
AHEAD = 50_000
MIXED = 50_000


def workload() -> tuple[int, int, list[str]]:
    """50,000 payments scheduled ahead, then 50,000 mixed calls, from a seeded generator."""
    ledger = Ledger()
    ts = 0
    for n in range(ACCOUNTS):
        ledger.create_account(ts + 1, f"acct-{n}")
        ledger.deposit(ts + 2, f"acct-{n}", 1000)
        ts += 2
    state, successes, checksum = 1, 0, 0
    last_payment, last_owner = "", ""
    for i in range(AHEAD + MIXED):
        state = state * 48271 % 2147483647
        ts += 1
        a = f"acct-{state % ACCOUNTS}"
        b = f"acct-{state // ACCOUNTS % ACCOUNTS}"
        cents = state // 1_000_000 % 1000 + 1
        kind = 0 if i < AHEAD else i % 5
        r = None
        if kind == 1:
            r = ledger.transfer(ts, a, b, cents)
        elif kind == 2:
            r = ledger.transfer_once(ts, f"key-{state % 10_000}", a, b, cents)
        elif kind == 3:
            if ledger.cancel_payment(ts, last_owner, last_payment):
                successes += 1
        elif kind == 4:
            r = ledger.deposit(ts, a, cents)
        else:
            payment_id = ledger.schedule_payment(ts, a, cents, 1 + state % 200_000)
            if payment_id is not None:
                last_payment, last_owner = payment_id, a
        if r is not None:
            successes += 1
            checksum = (checksum + r) % 1_000_000_007
    return successes, checksum, ledger.top_spenders(ts + 1, 3)


def many_operations() -> None:
    successes, checksum, top = within(3000, "100,000 operations", workload)
    eq(successes, 30752, "successful calls")
    eq(checksum, 27967944, "checksum of returned balances")
    eq(top, ["acct-551(16068)", "acct-144(14783)", "acct-960(14277)"], "top spenders")


test("L1 create accounts", create_accounts)
test("L1 deposits return the new balance", deposits)
test("L1 deposit to a missing account", deposit_missing)
test("L1 transfer returns the source balance", transfer_balance)
test("L1 transfer with insufficient funds changes nothing", transfer_insufficient)
test("L1 transfer needs two different existing accounts", transfer_accounts)
test("L2 top spenders by total outgoing", top_spenders)
test("L2 ties go to the smaller id and idle accounts count as 0", top_spenders_ties)
test("L2 n larger than the number of accounts", top_spenders_large_n)
test("L2 deposits, incoming money and failed transfers are not spending", not_spending)
test("L3 the first call with a key transfers", first_call_transfers)
test("L3 a retry returns the stored result and moves nothing", retry_replays)
test("L3 a reused key with different arguments returns none", reused_key)
test("L3 failed transfers are stored too", failures_stored)
test("L3 keys don't affect plain transfers", keys_and_plain_transfers)
test("L4 payment ids count up across accounts", payment_ids)
test("L4 a payment runs once its time comes", payment_runs)
test("L4 funds are checked when the payment runs", funds_checked_at_run_time)
test("L4 due payments run by due time, then by creation", due_order)
test("L4 a payment the balance can't cover is dropped", payment_dropped)
test("L4 cancel a pending payment", cancel_pending)
test("L4 payments run before the operation at their timestamp", payments_run_first)
test("L4 100,000 operations with up to 43,000 pending payments", many_operations)

run_tests()
