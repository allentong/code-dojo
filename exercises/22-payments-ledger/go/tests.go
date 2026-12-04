package main

import "fmt"

// maybe is a (value, ok) result in one comparable value. The value of a
// failed call is ignored.
type maybe[T comparable] struct {
	Value T
	OK    bool
}

func got[T comparable](value T, ok bool) maybe[T] {
	if !ok {
		return maybe[T]{}
	}
	return maybe[T]{value, true}
}

func some[T comparable](value T) maybe[T] { return maybe[T]{value, true} }

var noCents = maybe[int64]{}
var noID = maybe[string]{}

type balance struct {
	id    string
	cents int64
}

// funded returns a ledger with these accounts, created and funded at
// timestamps 1, 2, 3, ... Tests continue from timestamp 10.
func funded(balances ...balance) *Ledger {
	l := NewLedger()
	ts := int64(1)
	for _, b := range balances {
		l.CreateAccount(ts, b.id)
		ts++
		if b.cents > 0 {
			l.Deposit(ts, b.id, b.cents)
			ts++
		}
	}
	return l
}

func main() {
	Test("L1 create accounts", func() {
		l := NewLedger()
		EqualMsg("create acct-1", l.CreateAccount(1, "acct-1"), true)
		EqualMsg("create acct-2", l.CreateAccount(2, "acct-2"), true)
		EqualMsg("create acct-1 again", l.CreateAccount(3, "acct-1"), false)
	})
	Test("L1 deposits return the new balance", func() {
		l := NewLedger()
		l.CreateAccount(1, "acct-1")
		EqualMsg("deposit 500", got(l.Deposit(2, "acct-1", 500)), some[int64](500))
		EqualMsg("deposit 1250", got(l.Deposit(3, "acct-1", 1250)), some[int64](1750))
	})
	Test("L1 deposit to a missing account", func() {
		l := NewLedger()
		EqualMsg("deposit before the account exists", got(l.Deposit(1, "acct-9", 100)), noCents)
		EqualMsg("the deposit did not create the account", l.CreateAccount(2, "acct-9"), true)
		EqualMsg("a new account starts at 0", got(l.Deposit(3, "acct-9", 100)), some[int64](100))
	})
	Test("L1 transfer returns the source balance", func() {
		l := funded(balance{"ada", 1000}, balance{"grace", 0})
		EqualMsg("ada after the transfer", got(l.Transfer(10, "ada", "grace", 300)), some[int64](700))
		EqualMsg("grace received 300", got(l.Deposit(11, "grace", 1)), some[int64](301))
		EqualMsg("a transfer can empty the account", got(l.Transfer(12, "grace", "ada", 301)), some[int64](0))
		EqualMsg("ada received 301", got(l.Deposit(13, "ada", 1)), some[int64](1002))
	})
	Test("L1 transfer with insufficient funds changes nothing", func() {
		l := funded(balance{"ada", 100}, balance{"grace", 0})
		EqualMsg("transfer 101 of 100", got(l.Transfer(10, "ada", "grace", 101)), noCents)
		EqualMsg("ada unchanged", got(l.Deposit(11, "ada", 1)), some[int64](101))
		EqualMsg("grace unchanged", got(l.Deposit(12, "grace", 1)), some[int64](1))
	})
	Test("L1 transfer needs two different existing accounts", func() {
		l := funded(balance{"ada", 100})
		EqualMsg("missing target", got(l.Transfer(10, "ada", "linus", 10)), noCents)
		EqualMsg("missing source", got(l.Transfer(11, "linus", "ada", 10)), noCents)
		EqualMsg("same account", got(l.Transfer(12, "ada", "ada", 10)), noCents)
		EqualMsg("ada unchanged", got(l.Deposit(13, "ada", 1)), some[int64](101))
		EqualMsg("failed transfers create no accounts", l.CreateAccount(14, "linus"), true)
	})

	Test("L2 top spenders by total outgoing", func() {
		l := funded(balance{"ada", 1000}, balance{"grace", 1000}, balance{"linus", 1000})
		l.Transfer(10, "ada", "grace", 300)
		l.Transfer(11, "grace", "linus", 100)
		l.Transfer(12, "ada", "linus", 50)
		l.Transfer(13, "linus", "ada", 500)
		EqualMsg("top 3", l.TopSpenders(14, 3), []string{"linus(500)", "ada(350)", "grace(100)"})
		EqualMsg("top 2", l.TopSpenders(15, 2), []string{"linus(500)", "ada(350)"})
	})
	Test("L2 ties go to the smaller id and idle accounts count as 0", func() {
		l := funded(balance{"acct-c", 500}, balance{"acct-a", 0}, balance{"acct-b", 500}, balance{"acct-d", 0})
		l.Transfer(10, "acct-c", "acct-a", 200)
		l.Transfer(11, "acct-b", "acct-d", 200)
		EqualMsg("top 4", l.TopSpenders(12, 4), []string{"acct-b(200)", "acct-c(200)", "acct-a(0)", "acct-d(0)"})
	})
	Test("L2 n larger than the number of accounts", func() {
		l := NewLedger()
		EqualMsg("no accounts yet", l.TopSpenders(1, 5), []string{})
		l.CreateAccount(2, "ada")
		EqualMsg("one account", l.TopSpenders(3, 5), []string{"ada(0)"})
	})
	Test("L2 deposits, incoming money and failed transfers are not spending", func() {
		l := funded(balance{"ada", 1000}, balance{"grace", 0})
		EqualMsg("too much", got(l.Transfer(10, "ada", "grace", 5000)), noCents)
		EqualMsg("same account", got(l.Transfer(11, "ada", "ada", 10)), noCents)
		EqualMsg("grace has nothing", got(l.Transfer(12, "grace", "ada", 1)), noCents)
		EqualMsg("after failed transfers", l.TopSpenders(13, 2), []string{"ada(0)", "grace(0)"})
		EqualMsg("ada pays grace", got(l.Transfer(14, "ada", "grace", 400)), some[int64](600))
		EqualMsg("grace pays it back", got(l.Transfer(15, "grace", "ada", 400)), some[int64](0))
		EqualMsg("after two transfers", l.TopSpenders(16, 2), []string{"ada(400)", "grace(400)"})
	})

	Test("L3 the first call with a key transfers", func() {
		l := funded(balance{"ada", 1000}, balance{"grace", 0})
		EqualMsg("key-1", got(l.TransferOnce(10, "key-1", "ada", "grace", 300)), some[int64](700))
		EqualMsg("key-2 with the same arguments", got(l.TransferOnce(11, "key-2", "ada", "grace", 300)), some[int64](400))
		EqualMsg("grace received both", got(l.Deposit(12, "grace", 1)), some[int64](601))
	})
	Test("L3 a retry returns the stored result and moves nothing", func() {
		l := funded(balance{"ada", 1000}, balance{"grace", 0})
		EqualMsg("first call", got(l.TransferOnce(10, "key-1", "ada", "grace", 300)), some[int64](700))
		EqualMsg("deposit 50", got(l.Deposit(11, "ada", 50)), some[int64](750))
		EqualMsg("retry returns the stored balance", got(l.TransferOnce(12, "key-1", "ada", "grace", 300)), some[int64](700))
		EqualMsg("second retry", got(l.TransferOnce(13, "key-1", "ada", "grace", 300)), some[int64](700))
		EqualMsg("ada paid once", got(l.Deposit(14, "ada", 1)), some[int64](751))
		EqualMsg("grace received once", got(l.Deposit(15, "grace", 1)), some[int64](301))
		EqualMsg("top spender", l.TopSpenders(16, 1), []string{"ada(300)"})
	})
	Test("L3 a reused key with different arguments returns none", func() {
		l := funded(balance{"ada", 1000}, balance{"grace", 0}, balance{"linus", 0})
		EqualMsg("first call", got(l.TransferOnce(10, "key-1", "ada", "grace", 300)), some[int64](700))
		EqualMsg("different amount", got(l.TransferOnce(11, "key-1", "ada", "grace", 301)), noCents)
		EqualMsg("different target", got(l.TransferOnce(12, "key-1", "ada", "linus", 300)), noCents)
		EqualMsg("different source", got(l.TransferOnce(13, "key-1", "grace", "ada", 300)), noCents)
		EqualMsg("nothing moved", got(l.Deposit(14, "ada", 1)), some[int64](701))
		EqualMsg("the original call still replays", got(l.TransferOnce(15, "key-1", "ada", "grace", 300)), some[int64](700))
	})
	Test("L3 failed transfers are stored too", func() {
		l := funded(balance{"ada", 100}, balance{"grace", 0})
		EqualMsg("insufficient funds", got(l.TransferOnce(10, "key-1", "ada", "grace", 500)), noCents)
		EqualMsg("deposit 1000", got(l.Deposit(11, "ada", 1000)), some[int64](1100))
		EqualMsg("retry of a failed key", got(l.TransferOnce(12, "key-1", "ada", "grace", 500)), noCents)
		EqualMsg("a new key can succeed", got(l.TransferOnce(13, "key-2", "ada", "grace", 500)), some[int64](600))
	})
	Test("L3 keys don't affect plain transfers", func() {
		l := funded(balance{"ada", 500})
		EqualMsg("grace doesn't exist yet", got(l.TransferOnce(10, "key-1", "ada", "grace", 100)), noCents)
		EqualMsg("create grace", l.CreateAccount(11, "grace"), true)
		EqualMsg("key-1 stays failed", got(l.TransferOnce(12, "key-1", "ada", "grace", 100)), noCents)
		EqualMsg("plain transfer", got(l.Transfer(13, "ada", "grace", 100)), some[int64](400))
		EqualMsg("plain transfers never replay", got(l.Transfer(14, "ada", "grace", 100)), some[int64](300))
	})

	Test("L4 payment ids count up across accounts", func() {
		l := funded(balance{"ada", 1000}, balance{"grace", 1000})
		EqualMsg("ada", got(l.SchedulePayment(10, "ada", 100, 50)), some("payment1"))
		EqualMsg("grace", got(l.SchedulePayment(11, "grace", 100, 50)), some("payment2"))
		EqualMsg("missing account", got(l.SchedulePayment(12, "linus", 100, 50)), noID)
		EqualMsg("a failed call uses no id", got(l.SchedulePayment(13, "ada", 100, 50)), some("payment3"))
	})
	Test("L4 a payment runs once its time comes", func() {
		l := funded(balance{"ada", 1000})
		EqualMsg("due at 15", got(l.SchedulePayment(10, "ada", 300, 5)), some("payment1"))
		EqualMsg("not due yet", got(l.Deposit(14, "ada", 1)), some[int64](1001))
		EqualMsg("ran before TopSpenders at 15", l.TopSpenders(15, 1), []string{"ada(300)"})
		EqualMsg("ran exactly once", got(l.Deposit(16, "ada", 1)), some[int64](702))
	})
	Test("L4 funds are checked when the payment runs", func() {
		l := funded(balance{"ada", 0})
		EqualMsg("due at 20, balance 0", got(l.SchedulePayment(10, "ada", 500, 10)), some("payment1"))
		EqualMsg("scheduling holds nothing back", got(l.Deposit(11, "ada", 800)), some[int64](800))
		EqualMsg("ran at 20", got(l.Deposit(20, "ada", 1)), some[int64](301))
	})
	Test("L4 due payments run by due time, then by creation", func() {
		l := funded(balance{"ada", 100})
		EqualMsg("due at 30", got(l.SchedulePayment(10, "ada", 60, 20)), some("payment1"))
		EqualMsg("due at 25", got(l.SchedulePayment(11, "ada", 50, 14)), some("payment2"))
		// At 40 both are due. payment2 runs first and leaves 50, too little for payment1.
		EqualMsg("after the first pair", got(l.Deposit(40, "ada", 1)), some[int64](51))
		EqualMsg("due at 50", got(l.SchedulePayment(41, "ada", 30, 9)), some("payment3"))
		EqualMsg("also due at 50", got(l.SchedulePayment(42, "ada", 40, 8)), some("payment4"))
		// Same due time: payment3 was created first, runs, and leaves 21 for payment4.
		EqualMsg("after the second pair", got(l.Deposit(60, "ada", 1)), some[int64](22))
		EqualMsg("top spender", l.TopSpenders(61, 1), []string{"ada(80)"})
	})
	Test("L4 a payment the balance can't cover is dropped", func() {
		l := funded(balance{"ada", 100})
		EqualMsg("due at 20", got(l.SchedulePayment(10, "ada", 500, 10)), some("payment1"))
		EqualMsg("skipped at 20", got(l.Deposit(20, "ada", 1)), some[int64](101))
		EqualMsg("deposit 1000", got(l.Deposit(21, "ada", 1000)), some[int64](1101))
		EqualMsg("never retried", got(l.Deposit(40, "ada", 1)), some[int64](1102))
		EqualMsg("nothing left to cancel", l.CancelPayment(41, "ada", "payment1"), false)
		EqualMsg("top spender", l.TopSpenders(42, 1), []string{"ada(0)"})
	})
	Test("L4 cancel a pending payment", func() {
		l := funded(balance{"ada", 1000}, balance{"grace", 0})
		EqualMsg("due at 20", got(l.SchedulePayment(10, "ada", 300, 10)), some("payment1"))
		EqualMsg("another account's payment", l.CancelPayment(11, "grace", "payment1"), false)
		EqualMsg("unknown id", l.CancelPayment(12, "ada", "payment9"), false)
		EqualMsg("cancel", l.CancelPayment(13, "ada", "payment1"), true)
		EqualMsg("already cancelled", l.CancelPayment(14, "ada", "payment1"), false)
		EqualMsg("a cancelled payment never runs", got(l.Deposit(30, "ada", 1)), some[int64](1001))
	})
	Test("L4 payments run before the operation at their timestamp", func() {
		l := funded(balance{"ada", 1000}, balance{"grace", 100})
		EqualMsg("due at 20", got(l.SchedulePayment(10, "ada", 300, 10)), some("payment1"))
		EqualMsg("it already ran at 20", l.CancelPayment(20, "ada", "payment1"), false)
		EqualMsg("due at 30", got(l.SchedulePayment(21, "grace", 80, 9)), some("payment2"))
		EqualMsg("the payment left grace 20", got(l.Transfer(30, "grace", "ada", 50)), noCents)
		EqualMsg("grace sends the rest", got(l.TransferOnce(31, "key-1", "grace", "ada", 20)), some[int64](0))
		EqualMsg("top spenders", l.TopSpenders(32, 2), []string{"ada(300)", "grace(100)"})
	})

	// 50,000 payments scheduled ahead, then 50,000 mixed calls, from a seeded generator.
	Test("L4 100,000 operations with up to 43,000 pending payments", func() {
		const accounts, ahead, mixed = 1000, 50_000, 50_000
		name := func(n int64) string { return fmt.Sprintf("acct-%d", n) }
		var successes, checksum int64
		var top []string
		Within(3000, "100,000 operations", func() {
			l := NewLedger()
			ts := int64(0)
			for n := int64(0); n < accounts; n++ {
				ts++
				l.CreateAccount(ts, name(n))
				ts++
				l.Deposit(ts, name(n), 1000)
			}
			state := int64(1)
			lastPayment, lastOwner := "", ""
			for i := 0; i < ahead+mixed; i++ {
				state = state * 48271 % 2147483647
				ts++
				a := name(state % accounts)
				b := name(state / accounts % accounts)
				cents := state/1_000_000%1000 + 1
				kind := i % 5
				if i < ahead {
					kind = 0
				}
				var r maybe[int64]
				switch kind {
				case 1:
					r = got(l.Transfer(ts, a, b, cents))
				case 2:
					r = got(l.TransferOnce(ts, fmt.Sprintf("key-%d", state%10_000), a, b, cents))
				case 3:
					if l.CancelPayment(ts, lastOwner, lastPayment) {
						successes++
					}
				case 4:
					r = got(l.Deposit(ts, a, cents))
				default:
					if id, ok := l.SchedulePayment(ts, a, cents, 1+state%200_000); ok {
						lastPayment, lastOwner = id, a
					}
				}
				if r.OK {
					successes++
					checksum = (checksum + r.Value) % 1_000_000_007
				}
			}
			top = l.TopSpenders(ts+1, 3)
		})
		EqualMsg("successful calls", successes, 30752)
		EqualMsg("checksum of returned balances", checksum, 27967944)
		EqualMsg("top spenders", top, []string{"acct-551(16068)", "acct-144(14783)", "acct-960(14277)"})
	})

	RunTests()
}
