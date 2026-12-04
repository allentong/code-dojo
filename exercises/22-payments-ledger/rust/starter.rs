/// A ledger of account balances in integer cents. Every method gets a
/// timestamp `ts`, and timestamps strictly increase from call to call.
pub struct Ledger {
    // TODO: add your fields
}

impl Ledger {
    /// Creates a ledger with no accounts.
    pub fn new() -> Self {
        todo!("implement new")
    }

    // Level 1

    /// Opens an account with balance 0. False if `id` already exists.
    pub fn create_account(&mut self, ts: i64, id: &str) -> bool {
        todo!("implement create_account")
    }

    /// Adds `cents` and returns the new balance, or `None` if the account is missing.
    pub fn deposit(&mut self, ts: i64, id: &str, cents: i64) -> Option<i64> {
        todo!("implement deposit")
    }

    /// Moves `cents` from one account to another and returns the source
    /// balance. `None`, with nothing changed, if either account is missing,
    /// `from == to`, or the source holds less than `cents`.
    pub fn transfer(&mut self, ts: i64, from: &str, to: &str, cents: i64) -> Option<i64> {
        todo!("implement transfer")
    }

    // Level 2

    /// Up to `n` accounts as "id(total)", by total outgoing descending, then by id.
    pub fn top_spenders(&mut self, ts: i64, n: usize) -> Vec<String> {
        todo!("implement top_spenders")
    }

    // Level 3

    /// `transfer`, but a repeated `key` replays the stored result instead of
    /// moving money again. The same key with different arguments is `None`.
    pub fn transfer_once(&mut self, ts: i64, key: &str, from: &str, to: &str, cents: i64) -> Option<i64> {
        todo!("implement transfer_once")
    }

    // Level 4

    /// Schedules `cents` to leave account `id` at `ts + delay`. Returns
    /// "payment1", "payment2", ..., or `None` if the account is missing.
    pub fn schedule_payment(&mut self, ts: i64, id: &str, cents: i64, delay: i64) -> Option<String> {
        todo!("implement schedule_payment")
    }

    /// Cancels a pending payment owned by `id`. False if the payment is
    /// unknown, already ran or was dropped, or belongs to another account.
    pub fn cancel_payment(&mut self, ts: i64, id: &str, payment_id: &str) -> bool {
        todo!("implement cancel_payment")
    }
}
