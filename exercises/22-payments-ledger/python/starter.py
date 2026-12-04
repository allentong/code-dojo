class Ledger:
    """A ledger of account balances in integer cents. Every method gets a
    timestamp `ts`, and timestamps strictly increase from call to call."""

    def __init__(self) -> None:
        """Creates a ledger with no accounts."""
        raise NotImplementedError("TODO: implement __init__")

    # Level 1

    def create_account(self, ts: int, account_id: str) -> bool:
        """Opens an account with balance 0. False if `account_id` already exists."""
        raise NotImplementedError("TODO: implement create_account")

    def deposit(self, ts: int, account_id: str, cents: int) -> int | None:
        """Adds `cents` and returns the new balance, or None if the account is missing."""
        raise NotImplementedError("TODO: implement deposit")

    def transfer(self, ts: int, from_: str, to: str, cents: int) -> int | None:
        """Moves `cents` from one account to another and returns the source
        balance. None, with nothing changed, if either account is missing,
        `from_ == to`, or the source holds less than `cents`."""
        raise NotImplementedError("TODO: implement transfer")

    # Level 2

    def top_spenders(self, ts: int, n: int) -> list[str]:
        """Up to `n` accounts as "id(total)", by total outgoing descending, then by id."""
        raise NotImplementedError("TODO: implement top_spenders")

    # Level 3

    def transfer_once(self, ts: int, key: str, from_: str, to: str, cents: int) -> int | None:
        """transfer, but a repeated `key` replays the stored result instead of
        moving money again. The same key with different arguments is None."""
        raise NotImplementedError("TODO: implement transfer_once")

    # Level 4

    def schedule_payment(self, ts: int, account_id: str, cents: int, delay: int) -> str | None:
        """Schedules `cents` to leave the account at `ts + delay`. Returns
        "payment1", "payment2", ..., or None if the account is missing."""
        raise NotImplementedError("TODO: implement schedule_payment")

    def cancel_payment(self, ts: int, account_id: str, payment_id: str) -> bool:
        """Cancels a pending payment owned by `account_id`. False if the payment
        is unknown, already ran or was dropped, or belongs to another account."""
        raise NotImplementedError("TODO: implement cancel_payment")
