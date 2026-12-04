package main

import (
	"cmp"
	"container/heap"
	"fmt"
	"slices"
)

type account struct {
	balance  int64
	outgoing int64
}

// onceCall is a transferOnce call's arguments and the result it returned.
type onceCall struct {
	from, to string
	cents    int64
	balance  int64
	ok       bool
}

type payment struct {
	id    string
	seq   int64
	owner string
	cents int64
	due   int64
}

// paymentQueue is a min-heap of payments by due time, then creation order.
type paymentQueue []*payment

func (q paymentQueue) Len() int { return len(q) }
func (q paymentQueue) Less(i, j int) bool {
	if q[i].due != q[j].due {
		return q[i].due < q[j].due
	}
	return q[i].seq < q[j].seq
}
func (q paymentQueue) Swap(i, j int) { q[i], q[j] = q[j], q[i] }
func (q *paymentQueue) Push(x any)   { *q = append(*q, x.(*payment)) }
func (q *paymentQueue) Pop() any {
	old := *q
	p := old[len(old)-1]
	*q = old[:len(old)-1]
	return p
}

// Ledger keeps balances in integer cents. Every method first runs the
// scheduled payments that are due at its timestamp, then does its own work.
type Ledger struct {
	accounts     map[string]*account
	onceCalls    map[string]onceCall
	pending      map[string]*payment
	queue        paymentQueue
	paymentCount int64
}

func NewLedger() *Ledger {
	return &Ledger{
		accounts:  map[string]*account{},
		onceCalls: map[string]onceCall{},
		pending:   map[string]*payment{},
	}
}

func (l *Ledger) CreateAccount(ts int64, id string) bool {
	l.runDuePayments(ts)
	if _, exists := l.accounts[id]; exists {
		return false
	}
	l.accounts[id] = &account{}
	return true
}

func (l *Ledger) Deposit(ts int64, id string, cents int64) (int64, bool) {
	l.runDuePayments(ts)
	a, ok := l.accounts[id]
	if !ok {
		return 0, false
	}
	a.balance += cents
	return a.balance, true
}

func (l *Ledger) Transfer(ts int64, from, to string, cents int64) (int64, bool) {
	l.runDuePayments(ts)
	return l.move(from, to, cents)
}

func (l *Ledger) TopSpenders(ts int64, n int) []string {
	l.runDuePayments(ts)
	ids := make([]string, 0, len(l.accounts))
	for id := range l.accounts {
		ids = append(ids, id)
	}
	slices.SortFunc(ids, func(a, b string) int {
		if c := cmp.Compare(l.accounts[b].outgoing, l.accounts[a].outgoing); c != 0 {
			return c
		}
		return cmp.Compare(a, b)
	})
	out := []string{}
	for _, id := range ids[:min(n, len(ids))] {
		out = append(out, fmt.Sprintf("%s(%d)", id, l.accounts[id].outgoing))
	}
	return out
}

func (l *Ledger) TransferOnce(ts int64, key, from, to string, cents int64) (int64, bool) {
	l.runDuePayments(ts)
	if earlier, seen := l.onceCalls[key]; seen {
		if earlier.from == from && earlier.to == to && earlier.cents == cents {
			return earlier.balance, earlier.ok
		}
		return 0, false
	}
	balance, ok := l.move(from, to, cents)
	l.onceCalls[key] = onceCall{from: from, to: to, cents: cents, balance: balance, ok: ok}
	return balance, ok
}

func (l *Ledger) SchedulePayment(ts int64, id string, cents, delay int64) (string, bool) {
	l.runDuePayments(ts)
	if _, ok := l.accounts[id]; !ok {
		return "", false
	}
	l.paymentCount++
	p := &payment{
		id:    fmt.Sprintf("payment%d", l.paymentCount),
		seq:   l.paymentCount,
		owner: id,
		cents: cents,
		due:   ts + delay,
	}
	l.pending[p.id] = p
	heap.Push(&l.queue, p)
	return p.id, true
}

func (l *Ledger) CancelPayment(ts int64, id, paymentID string) bool {
	l.runDuePayments(ts)
	p, ok := l.pending[paymentID]
	if !ok || p.owner != id {
		return false
	}
	// The heap keeps the entry; runDuePayments skips ids that are no longer pending.
	delete(l.pending, paymentID)
	return true
}

// move is a transfer without the timestamp. It checks everything before it
// changes anything.
func (l *Ledger) move(from, to string, cents int64) (int64, bool) {
	src, okFrom := l.accounts[from]
	dst, okTo := l.accounts[to]
	if !okFrom || !okTo || from == to || src.balance < cents {
		return 0, false
	}
	src.balance -= cents
	src.outgoing += cents
	dst.balance += cents
	return src.balance, true
}

func (l *Ledger) runDuePayments(ts int64) {
	for len(l.queue) > 0 && l.queue[0].due <= ts {
		p := heap.Pop(&l.queue).(*payment)
		if _, ok := l.pending[p.id]; !ok {
			continue // cancelled
		}
		delete(l.pending, p.id)
		if a := l.accounts[p.owner]; a.balance >= p.cents {
			a.balance -= p.cents
			a.outgoing += p.cents
		}
	}
}
