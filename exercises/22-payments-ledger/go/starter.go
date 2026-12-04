package main

// Ledger keeps account balances in integer cents. Every method takes a
// timestamp ts; timestamps strictly increase from call to call. Methods that
// can fail return ok == false (and a zero value) instead of a result.
type Ledger struct {
	// your fields
}

// NewLedger returns a ledger with no accounts.
func NewLedger() *Ledger {
	panic("TODO: implement NewLedger")
}

// Level 1

// CreateAccount opens an account with balance 0. False if id already exists.
func (l *Ledger) CreateAccount(ts int64, id string) bool {
	panic("TODO: implement CreateAccount")
}

// Deposit adds cents and returns the new balance. Not ok if the account is missing.
func (l *Ledger) Deposit(ts int64, id string, cents int64) (int64, bool) {
	panic("TODO: implement Deposit")
}

// Transfer moves cents from one account to another and returns the source
// balance. Not ok, with nothing changed, if either account is missing,
// from == to, or the source holds less than cents.
func (l *Ledger) Transfer(ts int64, from, to string, cents int64) (int64, bool) {
	panic("TODO: implement Transfer")
}

// Level 2

// TopSpenders returns up to n accounts as "id(total)", by total outgoing
// descending, then by id.
func (l *Ledger) TopSpenders(ts int64, n int) []string {
	panic("TODO: implement TopSpenders")
}

// Level 3

// TransferOnce is Transfer, but a repeated key replays the stored result
// instead of moving money again. The same key with different arguments is not ok.
func (l *Ledger) TransferOnce(ts int64, key, from, to string, cents int64) (int64, bool) {
	panic("TODO: implement TransferOnce")
}

// Level 4

// SchedulePayment schedules cents to leave account id at ts + delay. It
// returns "payment1", "payment2", ..., or not ok if the account is missing.
func (l *Ledger) SchedulePayment(ts int64, id string, cents, delay int64) (string, bool) {
	panic("TODO: implement SchedulePayment")
}

// CancelPayment cancels a pending payment owned by id. False if the payment
// is unknown, already ran or was dropped, or belongs to another account.
func (l *Ledger) CancelPayment(ts int64, id, paymentID string) bool {
	panic("TODO: implement CancelPayment")
}
