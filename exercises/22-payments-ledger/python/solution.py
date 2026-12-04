import heapq
from dataclasses import dataclass
from typing import NamedTuple


@dataclass(slots=True)
class _Account:
    balance: int = 0
    outgoing: int = 0


class _Payment(NamedTuple):
    owner: str
    cents: int


class Ledger:
    """Balances in integer cents. Every method first runs the scheduled
    payments that are due at its timestamp, then does its own work."""

    def __init__(self) -> None:
        self._accounts: dict[str, _Account] = {}
        # key -> ((from, to, cents), result of the first call)
        self._once_calls: dict[str, tuple[tuple[str, str, int], int | None]] = {}
        self._pending: dict[str, _Payment] = {}
        # (due, creation number, payment id), earliest first. Cancelled payments
        # stay here until they reach the front; they are no longer in _pending.
        self._queue: list[tuple[int, int, str]] = []
        self._payment_count = 0

    def create_account(self, ts: int, account_id: str) -> bool:
        self._run_due_payments(ts)
        if account_id in self._accounts:
            return False
        self._accounts[account_id] = _Account()
        return True

    def deposit(self, ts: int, account_id: str, cents: int) -> int | None:
        self._run_due_payments(ts)
        account = self._accounts.get(account_id)
        if account is None:
            return None
        account.balance += cents
        return account.balance

    def transfer(self, ts: int, from_: str, to: str, cents: int) -> int | None:
        self._run_due_payments(ts)
        return self._move(from_, to, cents)

    def top_spenders(self, ts: int, n: int) -> list[str]:
        self._run_due_payments(ts)
        ranked = sorted(self._accounts.items(), key=lambda item: (-item[1].outgoing, item[0]))
        return [f"{account_id}({account.outgoing})" for account_id, account in ranked[:n]]

    def transfer_once(self, ts: int, key: str, from_: str, to: str, cents: int) -> int | None:
        self._run_due_payments(ts)
        args = (from_, to, cents)
        if key in self._once_calls:
            stored_args, result = self._once_calls[key]
            return result if stored_args == args else None
        result = self._move(from_, to, cents)
        self._once_calls[key] = (args, result)
        return result

    def schedule_payment(self, ts: int, account_id: str, cents: int, delay: int) -> str | None:
        self._run_due_payments(ts)
        if account_id not in self._accounts:
            return None
        self._payment_count += 1
        payment_id = f"payment{self._payment_count}"
        self._pending[payment_id] = _Payment(account_id, cents)
        heapq.heappush(self._queue, (ts + delay, self._payment_count, payment_id))
        return payment_id

    def cancel_payment(self, ts: int, account_id: str, payment_id: str) -> bool:
        self._run_due_payments(ts)
        payment = self._pending.get(payment_id)
        if payment is None or payment.owner != account_id:
            return False
        del self._pending[payment_id]
        return True

    def _move(self, from_: str, to: str, cents: int) -> int | None:
        """A transfer without the timestamp. Checks everything before it changes anything."""
        source = self._accounts.get(from_)
        target = self._accounts.get(to)
        if source is None or target is None or from_ == to or source.balance < cents:
            return None
        source.balance -= cents
        source.outgoing += cents
        target.balance += cents
        return source.balance

    def _run_due_payments(self, ts: int) -> None:
        while self._queue and self._queue[0][0] <= ts:
            _, _, payment_id = heapq.heappop(self._queue)
            payment = self._pending.pop(payment_id, None)
            if payment is None:
                continue  # cancelled
            account = self._accounts[payment.owner]
            if account.balance >= payment.cents:
                account.balance -= payment.cents
                account.outgoing += payment.cents
