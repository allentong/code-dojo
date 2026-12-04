import re
from bisect import bisect_left, bisect_right
from dataclasses import dataclass, replace


@dataclass(frozen=True)
class Message:
    id: int
    channel: str
    author: str
    text: str
    edited: bool


class ChatStore:
    """Every channel's messages, with ids from one counter starting at 1."""

    def __init__(self) -> None:
        self._next_id = 1
        self._messages: dict[int, Message] = {}  # live messages only
        # Every id posted to each channel, ascending. Removed ids stay; readers skip them.
        self._channel_ids: dict[str, list[int]] = {}
        self._last_read: dict[tuple[str, str], int] = {}  # (user, channel) -> highest id read

    # Level 1

    def post(self, channel: str, author: str, text: str) -> int:
        """Stores a new message and returns its id."""
        message_id = self._next_id
        self._next_id += 1
        self._messages[message_id] = Message(message_id, channel, author, text, False)
        self._channel_ids.setdefault(channel, []).append(message_id)
        return message_id

    def edit(self, message_id: int, author: str, text: str) -> bool:
        """Replaces the text and marks the message edited. False if the message
        is missing, removed or not written by `author`."""
        message = self._messages.get(message_id)
        if message is None or message.author != author:
            return False
        self._messages[message_id] = replace(message, text=text, edited=True)
        return True

    def remove(self, message_id: int, author: str) -> bool:
        """Deletes the message. Same rules as `edit`."""
        message = self._messages.get(message_id)
        if message is None or message.author != author:
            return False
        del self._messages[message_id]
        return True

    def get(self, message_id: int) -> Message | None:
        """The message, or None if it is missing or removed."""
        return self._messages.get(message_id)

    # Level 2

    def history(
        self, channel: str, limit: int, *, before: int | None = None, after: int | None = None
    ) -> list[Message]:
        """One page of the channel's live messages, newest first. Pass at most
        one of `before` and `after`. `limit` is clamped to 1..100."""
        if before is not None and after is not None:
            raise ValueError("pass before or after, not both")
        ids = self._channel_ids.get(channel, [])
        size = min(100, max(1, limit))
        page: list[Message] = []
        if after is not None:
            # Collect the oldest ids above the cursor, then flip to newest first.
            for i in range(bisect_right(ids, after), len(ids)):
                if len(page) == size:
                    break
                if (message := self._messages.get(ids[i])) is not None:
                    page.append(message)
            page.reverse()
            return page
        end = len(ids) if before is None else bisect_left(ids, before)
        for i in range(end - 1, -1, -1):
            if len(page) == size:
                break
            if (message := self._messages.get(ids[i])) is not None:
                page.append(message)
        return page

    # Level 3

    def mark_read(self, user: str, channel: str, message_id: int) -> None:
        """Records that `user` has read `channel` up to `message_id`. Never moves backwards."""
        key = (user, channel)
        self._last_read[key] = max(self._last_read.get(key, 0), message_id)

    def unread_count(self, user: str, channel: str) -> int:
        """Live messages above the user's last read id, not written by the user."""
        return len(self._unread(user, channel))

    def mentions(self, user: str, channel: str) -> list[int]:
        """Ids of the user's unread messages that mention "@user", newest first."""
        pattern = re.compile("@" + re.escape(user) + "(?![A-Za-z0-9_])")
        return [m.id for m in self._unread(user, channel) if pattern.search(m.text)]

    def _unread(self, user: str, channel: str) -> list[Message]:
        """Live messages by others above the user's last read id, newest first."""
        ids = self._channel_ids.get(channel, [])
        start = bisect_right(ids, self._last_read.get((user, channel), 0))
        newer = (self._messages.get(i) for i in reversed(ids[start:]))
        return [m for m in newer if m is not None and m.author != user]
