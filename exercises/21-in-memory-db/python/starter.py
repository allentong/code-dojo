class InMemoryDb:
    """An in-memory database of records, each with a key and string fields.
    Every call gets a timestamp `ts`, and timestamps strictly increase."""

    def __init__(self) -> None:
        """Creates an empty database."""
        raise NotImplementedError("TODO: implement __init__")

    # Level 1

    def set(self, ts: int, key: str, field: str, value: str) -> None:
        """Stores `value` in the record's `field`, replacing any previous value."""
        raise NotImplementedError("TODO: implement set")

    def get(self, ts: int, key: str, field: str) -> str | None:
        """The field's value, or None if the record or field doesn't exist."""
        raise NotImplementedError("TODO: implement get")

    def delete(self, ts: int, key: str, field: str) -> bool:
        """Removes the field. Returns True if it existed."""
        raise NotImplementedError("TODO: implement delete")

    # Level 2

    def scan(self, ts: int, key: str) -> list[str]:
        """The record's fields as "field(value)", sorted by field. [] for a missing record."""
        raise NotImplementedError("TODO: implement scan")

    def scan_prefix(self, ts: int, key: str, prefix: str) -> list[str]:
        """Like scan, but only the fields whose name starts with `prefix`."""
        raise NotImplementedError("TODO: implement scan_prefix")

    # Level 3

    def set_with_ttl(self, ts: int, key: str, field: str, value: str, ttl: int) -> None:
        """Like set, but the field only exists while ts <= t < ts + ttl."""
        raise NotImplementedError("TODO: implement set_with_ttl")

    # Level 4

    def backup(self, ts: int) -> int:
        """Saves a snapshot. Returns how many records have at least one live field."""
        raise NotImplementedError("TODO: implement backup")

    def restore(self, ts: int, backup_ts: int) -> None:
        """Replaces the database with the latest backup taken at or before
        `backup_ts`. Fields with a TTL get the lifetime they had left at backup
        time, counted from `ts`."""
        raise NotImplementedError("TODO: implement restore")
