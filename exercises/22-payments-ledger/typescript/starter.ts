// A ledger of accounts in integer cents. Every method takes a timestamp `ts`;
// timestamps strictly increase from call to call. `null` means none.
export class Ledger {
  // TODO: add your fields.

  // Level 1

  // Open an account with balance 0. False if `id` already exists.
  createAccount(ts: number, id: string): boolean {
    throw new Error("TODO: implement createAccount");
  }

  // Add `cents` and return the new balance, or null if the account is missing.
  deposit(ts: number, id: string, cents: number): number | null {
    throw new Error("TODO: implement deposit");
  }

  // Move `cents` from `from` to `to` and return the balance of `from`. Null,
  // with nothing changed, if either account is missing, `from === to`, or
  // `from` holds less than `cents`.
  transfer(ts: number, from: string, to: string, cents: number): number | null {
    throw new Error("TODO: implement transfer");
  }

  // Level 2

  // Up to `n` accounts as "id(total)", by total outgoing descending, then id.
  topSpenders(ts: number, n: number): string[] {
    throw new Error("TODO: implement topSpenders");
  }

  // Level 3

  // Like transfer, but a repeated `key` replays the stored result instead of
  // moving money again. Same key with different arguments: null.
  transferOnce(ts: number, key: string, from: string, to: string, cents: number): number | null {
    throw new Error("TODO: implement transferOnce");
  }

  // Level 4

  // Schedule `cents` to leave account `id` at `ts + delay`. Returns "payment1",
  // "payment2", ..., or null if the account is missing.
  schedulePayment(ts: number, id: string, cents: number, delay: number): string | null {
    throw new Error("TODO: implement schedulePayment");
  }

  // Cancel a pending payment owned by `id`. False if it is unknown, already
  // ran or was dropped, or belongs to another account.
  cancelPayment(ts: number, id: string, paymentId: string): boolean {
    throw new Error("TODO: implement cancelPayment");
  }
}
