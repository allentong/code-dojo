from collections.abc import Hashable
from typing import Generic, TypeVar

K = TypeVar("K", bound=Hashable)
V = TypeVar("V")


class LruCache(Generic[K, V]):
    """A fixed-capacity cache that evicts the least recently used key."""

    def __init__(self, capacity: int) -> None:
        """`capacity` is at least 1."""
        raise NotImplementedError("TODO: implement __init__")

    def get(self, key: K) -> V | None:
        """Return the value for `key` (None if absent) and mark `key` as most recently used."""
        raise NotImplementedError("TODO: implement get")

    def put(self, key: K, value: V) -> None:
        """Insert or update `key` and mark it as most recently used. If the cache
        now holds more than `capacity` entries, evict the least recently used one."""
        raise NotImplementedError("TODO: implement put")

    def __len__(self) -> int:
        """How many entries the cache holds."""
        raise NotImplementedError("TODO: implement __len__")
