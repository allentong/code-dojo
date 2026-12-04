import bisect
import math
from typing import NamedTuple


class _Field(NamedTuple):
    value: str
    expires_at: float  # the field lives while ts < expires_at; math.inf never expires


# key -> field name -> field
Records = dict[str, dict[str, _Field]]


def _rebase(records: Records, from_ts: float, to_ts: float) -> Records:
    """Copies the fields that are live at `from_ts` and moves each expiry by
    `to_ts - from_ts`, so a field keeps the lifetime it had left. A backup is
    stored relative to time 0 (each expiry becomes the remaining lifetime), and
    a restore moves it forward to the restore time. math.inf stays math.inf."""
    copy: Records = {}
    for key, fields in records.items():
        kept = {
            name: _Field(f.value, f.expires_at - from_ts + to_ts)
            for name, f in fields.items()
            if from_ts < f.expires_at
        }
        if kept:
            copy[key] = kept
    return copy


class InMemoryDb:
    """An in-memory database of records, each with a key and string fields.
    Every call gets a timestamp `ts`, and timestamps strictly increase."""

    def __init__(self) -> None:
        self._records: Records = {}
        self._backup_times: list[int] = []  # ascending
        self._backups: list[Records] = []

    # Level 1

    def set(self, ts: int, key: str, field: str, value: str) -> None:
        self._records.setdefault(key, {})[field] = _Field(value, math.inf)

    def get(self, ts: int, key: str, field: str) -> str | None:
        f = self._live(ts, key, field)
        return None if f is None else f.value

    def delete(self, ts: int, key: str, field: str) -> bool:
        if self._live(ts, key, field) is None:
            return False
        fields = self._records[key]
        del fields[field]
        if not fields:
            del self._records[key]
        return True

    # Level 2

    def scan(self, ts: int, key: str) -> list[str]:
        return self.scan_prefix(ts, key, "")

    def scan_prefix(self, ts: int, key: str, prefix: str) -> list[str]:
        fields = self._records.get(key, {})
        return [
            f"{name}({f.value})"
            for name, f in sorted(fields.items())
            if name.startswith(prefix) and ts < f.expires_at
        ]

    # Level 3

    def set_with_ttl(self, ts: int, key: str, field: str, value: str, ttl: int) -> None:
        self._records.setdefault(key, {})[field] = _Field(value, ts + ttl)

    # Level 4

    def backup(self, ts: int) -> int:
        snapshot = _rebase(self._records, ts, 0)
        self._backup_times.append(ts)
        self._backups.append(snapshot)
        return len(snapshot)

    def restore(self, ts: int, backup_ts: int) -> None:
        # bisect_right finds the first backup taken after backup_ts.
        i = bisect.bisect_right(self._backup_times, backup_ts)
        self._records = _rebase(self._backups[i - 1], 0, ts)

    def _live(self, ts: int, key: str, field: str) -> _Field | None:
        f = self._records.get(key, {}).get(field)
        return f if f is not None and ts < f.expires_at else None
