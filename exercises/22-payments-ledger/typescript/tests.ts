import { eq, run, test, within } from "./dojo.js";
import { Ledger } from "./solution.js";

// A ledger with these accounts, created and funded at timestamps 1, 2, 3, ...
// Tests continue from timestamp 10.
function funded(balances: Array<[string, number]>): Ledger {
  const ledger = new Ledger();
  let ts = 1;
  for (const [id, cents] of balances) {
    ledger.createAccount(ts++, id);
    if (cents > 0) ledger.deposit(ts++, id, cents);
  }
  return ledger;
}

test("L1 create accounts", () => {
  const ledger = new Ledger();
  eq(ledger.createAccount(1, "acct-1"), true, "create acct-1");
  eq(ledger.createAccount(2, "acct-2"), true, "create acct-2");
  eq(ledger.createAccount(3, "acct-1"), false, "create acct-1 again");
});

test("L1 deposits return the new balance", () => {
  const ledger = new Ledger();
  ledger.createAccount(1, "acct-1");
  eq(ledger.deposit(2, "acct-1", 500), 500);
  eq(ledger.deposit(3, "acct-1", 1250), 1750);
});

test("L1 deposit to a missing account", () => {
  const ledger = new Ledger();
  eq(ledger.deposit(1, "acct-9", 100), null, "deposit before the account exists");
  eq(ledger.createAccount(2, "acct-9"), true, "the deposit did not create the account");
  eq(ledger.deposit(3, "acct-9", 100), 100, "a new account starts at 0");
});

test("L1 transfer returns the source balance", () => {
  const ledger = funded([["ada", 1000], ["grace", 0]]);
  eq(ledger.transfer(10, "ada", "grace", 300), 700, "ada after the transfer");
  eq(ledger.deposit(11, "grace", 1), 301, "grace received 300");
  eq(ledger.transfer(12, "grace", "ada", 301), 0, "a transfer can empty the account");
  eq(ledger.deposit(13, "ada", 1), 1002, "ada received 301");
});

test("L1 transfer with insufficient funds changes nothing", () => {
  const ledger = funded([["ada", 100], ["grace", 0]]);
  eq(ledger.transfer(10, "ada", "grace", 101), null, "transfer 101 of 100");
  eq(ledger.deposit(11, "ada", 1), 101, "ada unchanged");
  eq(ledger.deposit(12, "grace", 1), 1, "grace unchanged");
});

test("L1 transfer needs two different existing accounts", () => {
  const ledger = funded([["ada", 100]]);
  eq(ledger.transfer(10, "ada", "linus", 10), null, "missing target");
  eq(ledger.transfer(11, "linus", "ada", 10), null, "missing source");
  eq(ledger.transfer(12, "ada", "ada", 10), null, "same account");
  eq(ledger.deposit(13, "ada", 1), 101, "ada unchanged");
  eq(ledger.createAccount(14, "linus"), true, "failed transfers create no accounts");
});

test("L2 top spenders by total outgoing", () => {
  const ledger = funded([["ada", 1000], ["grace", 1000], ["linus", 1000]]);
  ledger.transfer(10, "ada", "grace", 300);
  ledger.transfer(11, "grace", "linus", 100);
  ledger.transfer(12, "ada", "linus", 50);
  ledger.transfer(13, "linus", "ada", 500);
  eq(ledger.topSpenders(14, 3), ["linus(500)", "ada(350)", "grace(100)"]);
  eq(ledger.topSpenders(15, 2), ["linus(500)", "ada(350)"]);
});

test("L2 ties go to the smaller id and idle accounts count as 0", () => {
  const ledger = funded([["acct-c", 500], ["acct-a", 0], ["acct-b", 500], ["acct-d", 0]]);
  ledger.transfer(10, "acct-c", "acct-a", 200);
  ledger.transfer(11, "acct-b", "acct-d", 200);
  eq(ledger.topSpenders(12, 4), ["acct-b(200)", "acct-c(200)", "acct-a(0)", "acct-d(0)"]);
});

test("L2 n larger than the number of accounts", () => {
  const ledger = new Ledger();
  eq(ledger.topSpenders(1, 5), [], "no accounts yet");
  ledger.createAccount(2, "ada");
  eq(ledger.topSpenders(3, 5), ["ada(0)"]);
});

test("L2 deposits, incoming money and failed transfers are not spending", () => {
  const ledger = funded([["ada", 1000], ["grace", 0]]);
  eq(ledger.transfer(10, "ada", "grace", 5000), null, "too much");
  eq(ledger.transfer(11, "ada", "ada", 10), null, "same account");
  eq(ledger.transfer(12, "grace", "ada", 1), null, "grace has nothing");
  eq(ledger.topSpenders(13, 2), ["ada(0)", "grace(0)"], "after failed transfers");
  eq(ledger.transfer(14, "ada", "grace", 400), 600);
  eq(ledger.transfer(15, "grace", "ada", 400), 0);
  eq(ledger.topSpenders(16, 2), ["ada(400)", "grace(400)"], "after two transfers");
});

test("L3 the first call with a key transfers", () => {
  const ledger = funded([["ada", 1000], ["grace", 0]]);
  eq(ledger.transferOnce(10, "key-1", "ada", "grace", 300), 700, "key-1");
  eq(ledger.transferOnce(11, "key-2", "ada", "grace", 300), 400, "key-2 with the same arguments");
  eq(ledger.deposit(12, "grace", 1), 601, "grace received both");
});

test("L3 a retry returns the stored result and moves nothing", () => {
  const ledger = funded([["ada", 1000], ["grace", 0]]);
  eq(ledger.transferOnce(10, "key-1", "ada", "grace", 300), 700, "first call");
  eq(ledger.deposit(11, "ada", 50), 750);
  eq(ledger.transferOnce(12, "key-1", "ada", "grace", 300), 700, "retry returns the stored balance");
  eq(ledger.transferOnce(13, "key-1", "ada", "grace", 300), 700, "second retry");
  eq(ledger.deposit(14, "ada", 1), 751, "ada paid once");
  eq(ledger.deposit(15, "grace", 1), 301, "grace received once");
  eq(ledger.topSpenders(16, 1), ["ada(300)"]);
});

test("L3 a reused key with different arguments returns none", () => {
  const ledger = funded([["ada", 1000], ["grace", 0], ["linus", 0]]);
  eq(ledger.transferOnce(10, "key-1", "ada", "grace", 300), 700, "first call");
  eq(ledger.transferOnce(11, "key-1", "ada", "grace", 301), null, "different amount");
  eq(ledger.transferOnce(12, "key-1", "ada", "linus", 300), null, "different target");
  eq(ledger.transferOnce(13, "key-1", "grace", "ada", 300), null, "different source");
  eq(ledger.deposit(14, "ada", 1), 701, "nothing moved");
  eq(ledger.transferOnce(15, "key-1", "ada", "grace", 300), 700, "the original call still replays");
});

test("L3 failed transfers are stored too", () => {
  const ledger = funded([["ada", 100], ["grace", 0]]);
  eq(ledger.transferOnce(10, "key-1", "ada", "grace", 500), null, "insufficient funds");
  eq(ledger.deposit(11, "ada", 1000), 1100);
  eq(ledger.transferOnce(12, "key-1", "ada", "grace", 500), null, "retry of a failed key");
  eq(ledger.transferOnce(13, "key-2", "ada", "grace", 500), 600, "a new key can succeed");
});

test("L3 keys don't affect plain transfers", () => {
  const ledger = funded([["ada", 500]]);
  eq(ledger.transferOnce(10, "key-1", "ada", "grace", 100), null, "grace doesn't exist yet");
  eq(ledger.createAccount(11, "grace"), true);
  eq(ledger.transferOnce(12, "key-1", "ada", "grace", 100), null, "key-1 stays failed");
  eq(ledger.transfer(13, "ada", "grace", 100), 400, "plain transfer");
  eq(ledger.transfer(14, "ada", "grace", 100), 300, "plain transfers never replay");
});

test("L4 payment ids count up across accounts", () => {
  const ledger = funded([["ada", 1000], ["grace", 1000]]);
  eq(ledger.schedulePayment(10, "ada", 100, 50), "payment1");
  eq(ledger.schedulePayment(11, "grace", 100, 50), "payment2");
  eq(ledger.schedulePayment(12, "linus", 100, 50), null, "missing account");
  eq(ledger.schedulePayment(13, "ada", 100, 50), "payment3", "a failed call uses no id");
});

test("L4 a payment runs once its time comes", () => {
  const ledger = funded([["ada", 1000]]);
  eq(ledger.schedulePayment(10, "ada", 300, 5), "payment1", "due at 15");
  eq(ledger.deposit(14, "ada", 1), 1001, "not due yet");
  eq(ledger.topSpenders(15, 1), ["ada(300)"], "ran before topSpenders at 15");
  eq(ledger.deposit(16, "ada", 1), 702, "ran exactly once");
});

test("L4 funds are checked when the payment runs", () => {
  const ledger = funded([["ada", 0]]);
  eq(ledger.schedulePayment(10, "ada", 500, 10), "payment1", "due at 20, balance 0");
  eq(ledger.deposit(11, "ada", 800), 800, "scheduling holds nothing back");
  eq(ledger.deposit(20, "ada", 1), 301, "ran at 20");
});

test("L4 due payments run by due time, then by creation", () => {
  const ledger = funded([["ada", 100]]);
  eq(ledger.schedulePayment(10, "ada", 60, 20), "payment1", "due at 30");
  eq(ledger.schedulePayment(11, "ada", 50, 14), "payment2", "due at 25");
  // At 40 both are due. payment2 runs first and leaves 50, too little for payment1.
  eq(ledger.deposit(40, "ada", 1), 51, "after the first pair");
  eq(ledger.schedulePayment(41, "ada", 30, 9), "payment3", "due at 50");
  eq(ledger.schedulePayment(42, "ada", 40, 8), "payment4", "due at 50");
  // Same due time: payment3 was created first, runs, and leaves 21 for payment4.
  eq(ledger.deposit(60, "ada", 1), 22, "after the second pair");
  eq(ledger.topSpenders(61, 1), ["ada(80)"]);
});

test("L4 a payment the balance can't cover is dropped", () => {
  const ledger = funded([["ada", 100]]);
  eq(ledger.schedulePayment(10, "ada", 500, 10), "payment1", "due at 20");
  eq(ledger.deposit(20, "ada", 1), 101, "skipped at 20");
  eq(ledger.deposit(21, "ada", 1000), 1101);
  eq(ledger.deposit(40, "ada", 1), 1102, "never retried");
  eq(ledger.cancelPayment(41, "ada", "payment1"), false, "nothing left to cancel");
  eq(ledger.topSpenders(42, 1), ["ada(0)"]);
});

test("L4 cancel a pending payment", () => {
  const ledger = funded([["ada", 1000], ["grace", 0]]);
  eq(ledger.schedulePayment(10, "ada", 300, 10), "payment1", "due at 20");
  eq(ledger.cancelPayment(11, "grace", "payment1"), false, "another account's payment");
  eq(ledger.cancelPayment(12, "ada", "payment9"), false, "unknown id");
  eq(ledger.cancelPayment(13, "ada", "payment1"), true, "cancel");
  eq(ledger.cancelPayment(14, "ada", "payment1"), false, "already cancelled");
  eq(ledger.deposit(30, "ada", 1), 1001, "a cancelled payment never runs");
});

test("L4 payments run before the operation at their timestamp", () => {
  const ledger = funded([["ada", 1000], ["grace", 100]]);
  eq(ledger.schedulePayment(10, "ada", 300, 10), "payment1", "due at 20");
  eq(ledger.cancelPayment(20, "ada", "payment1"), false, "it already ran at 20");
  eq(ledger.schedulePayment(21, "grace", 80, 9), "payment2", "due at 30");
  eq(ledger.transfer(30, "grace", "ada", 50), null, "the payment left grace 20");
  eq(ledger.transferOnce(31, "key-1", "grace", "ada", 20), 0);
  eq(ledger.topSpenders(32, 2), ["ada(300)", "grace(100)"]);
});

// 50,000 payments scheduled ahead, then 50,000 mixed calls, from a seeded generator.
test("L4 100,000 operations with up to 43,000 pending payments", () => {
  const accounts = 1000;
  const ahead = 50_000;
  const mixed = 50_000;
  const name = (n: number) => `acct-${n}`;
  const result = within(3000, "100,000 operations", () => {
    const ledger = new Ledger();
    let ts = 0;
    for (let n = 0; n < accounts; n++) {
      ledger.createAccount(++ts, name(n));
      ledger.deposit(++ts, name(n), 1000);
    }
    let state = 1;
    let successes = 0;
    let checksum = 0;
    let lastPayment = "";
    let lastOwner = "";
    for (let i = 0; i < ahead + mixed; i++) {
      state = (state * 48271) % 2147483647;
      ts++;
      const a = name(state % accounts);
      const b = name(Math.floor(state / accounts) % accounts);
      const cents = (Math.floor(state / 1_000_000) % 1000) + 1;
      let r: number | null = null;
      switch (i < ahead ? 0 : i % 5) {
        case 1:
          r = ledger.transfer(ts, a, b, cents);
          break;
        case 2:
          r = ledger.transferOnce(ts, `key-${state % 10_000}`, a, b, cents);
          break;
        case 3:
          if (ledger.cancelPayment(ts, lastOwner, lastPayment)) successes++;
          break;
        case 4:
          r = ledger.deposit(ts, a, cents);
          break;
        default: {
          const id = ledger.schedulePayment(ts, a, cents, 1 + (state % 200_000));
          if (id !== null) {
            lastPayment = id;
            lastOwner = a;
          }
        }
      }
      if (r !== null) {
        successes++;
        checksum = (checksum + r) % 1_000_000_007;
      }
    }
    return { successes, checksum, top: ledger.topSpenders(ts + 1, 3) };
  });
  eq(result.successes, 30752, "successful calls");
  eq(result.checksum, 27967944, "checksum of returned balances");
  eq(result.top, ["acct-551(16068)", "acct-144(14783)", "acct-960(14277)"], "top spenders");
});

await run();
