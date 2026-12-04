use std::cmp::Reverse;
use std::collections::{BinaryHeap, HashMap};

#[derive(Default)]
struct Account {
    balance: i64,
    outgoing: i64,
}

/// A transfer_once call's arguments and the result it returned.
struct OnceCall {
    from: String,
    to: String,
    cents: i64,
    result: Option<i64>,
}

struct Payment {
    owner: String,
    cents: i64,
}

/// Balances in integer cents. Every method first runs the scheduled payments
/// that are due at its timestamp, then does its own work.
#[derive(Default)]
pub struct Ledger {
    accounts: HashMap<String, Account>,
    once_calls: HashMap<String, OnceCall>,
    pending: HashMap<String, Payment>,
    /// (due time, payment number, payment id), earliest first. Cancelled
    /// payments stay here until they reach the top; they are no longer in `pending`.
    queue: BinaryHeap<Reverse<(i64, u64, String)>>,
    payment_count: u64,
}

impl Ledger {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn create_account(&mut self, ts: i64, id: &str) -> bool {
        self.run_due_payments(ts);
        if self.accounts.contains_key(id) {
            return false;
        }
        self.accounts.insert(id.to_string(), Account::default());
        true
    }

    pub fn deposit(&mut self, ts: i64, id: &str, cents: i64) -> Option<i64> {
        self.run_due_payments(ts);
        let account = self.accounts.get_mut(id)?;
        account.balance += cents;
        Some(account.balance)
    }

    pub fn transfer(&mut self, ts: i64, from: &str, to: &str, cents: i64) -> Option<i64> {
        self.run_due_payments(ts);
        self.move_money(from, to, cents)
    }

    pub fn top_spenders(&mut self, ts: i64, n: usize) -> Vec<String> {
        self.run_due_payments(ts);
        let mut ranked: Vec<(&String, i64)> = self.accounts.iter().map(|(id, a)| (id, a.outgoing)).collect();
        ranked.sort_by(|(id_a, out_a), (id_b, out_b)| out_b.cmp(out_a).then_with(|| id_a.cmp(id_b)));
        ranked.into_iter().take(n).map(|(id, outgoing)| format!("{id}({outgoing})")).collect()
    }

    pub fn transfer_once(&mut self, ts: i64, key: &str, from: &str, to: &str, cents: i64) -> Option<i64> {
        self.run_due_payments(ts);
        if let Some(earlier) = self.once_calls.get(key) {
            let same = earlier.from == from && earlier.to == to && earlier.cents == cents;
            return if same { earlier.result } else { None };
        }
        let result = self.move_money(from, to, cents);
        let call = OnceCall { from: from.to_string(), to: to.to_string(), cents, result };
        self.once_calls.insert(key.to_string(), call);
        result
    }

    pub fn schedule_payment(&mut self, ts: i64, id: &str, cents: i64, delay: i64) -> Option<String> {
        self.run_due_payments(ts);
        if !self.accounts.contains_key(id) {
            return None;
        }
        self.payment_count += 1;
        let payment_id = format!("payment{}", self.payment_count);
        self.pending.insert(payment_id.clone(), Payment { owner: id.to_string(), cents });
        self.queue.push(Reverse((ts + delay, self.payment_count, payment_id.clone())));
        Some(payment_id)
    }

    pub fn cancel_payment(&mut self, ts: i64, id: &str, payment_id: &str) -> bool {
        self.run_due_payments(ts);
        match self.pending.get(payment_id) {
            Some(payment) if payment.owner == id => {
                self.pending.remove(payment_id);
                true
            }
            _ => false,
        }
    }

    /// A transfer without the timestamp. Checks everything before it changes anything.
    fn move_money(&mut self, from: &str, to: &str, cents: i64) -> Option<i64> {
        if from == to || !self.accounts.contains_key(to) {
            return None;
        }
        let source = self.accounts.get_mut(from).filter(|a| a.balance >= cents)?;
        source.balance -= cents;
        source.outgoing += cents;
        let balance = source.balance;
        self.accounts.get_mut(to).expect("checked above").balance += cents;
        Some(balance)
    }

    fn run_due_payments(&mut self, ts: i64) {
        while self.queue.peek().is_some_and(|Reverse((due, _, _))| *due <= ts) {
            let Reverse((_, _, payment_id)) = self.queue.pop().expect("peeked above");
            // A cancelled payment is no longer pending.
            let Some(payment) = self.pending.remove(&payment_id) else { continue };
            let account = self.accounts.get_mut(&payment.owner).expect("payments belong to accounts");
            if account.balance >= payment.cents {
                account.balance -= payment.cents;
                account.outgoing += payment.cents;
            }
        }
    }
}
