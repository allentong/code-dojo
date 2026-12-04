from dataclasses import dataclass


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
        raise NotImplementedError("TODO: implement ChatStore")

    # Level 1

    def post(self, channel: str, author: str, text: str) -> int:
        """Stores a new message and returns its id."""
        raise NotImplementedError("TODO: implement post")

    def edit(self, message_id: int, author: str, text: str) -> bool:
        """Replaces the text and marks the message edited. False if the message
        is missing, removed or not written by `author`."""
        raise NotImplementedError("TODO: implement edit")

    def remove(self, message_id: int, author: str) -> bool:
        """Deletes the message. Same rules as `edit`."""
        raise NotImplementedError("TODO: implement remove")

    def get(self, message_id: int) -> Message | None:
        """The message, or None if it is missing or removed."""
        raise NotImplementedError("TODO: implement get")

    # Level 2

    def history(
        self, channel: str, limit: int, *, before: int | None = None, after: int | None = None
    ) -> list[Message]:
        """One page of the channel's live messages, newest first. Pass at most
        one of `before` and `after`. `limit` is clamped to 1..100."""
        raise NotImplementedError("TODO: implement history")

    # Level 3

    def mark_read(self, user: str, channel: str, message_id: int) -> None:
        """Records that `user` has read `channel` up to `message_id`. Never moves backwards."""
        raise NotImplementedError("TODO: implement mark_read")

    def unread_count(self, user: str, channel: str) -> int:
        """Live messages above the user's last read id, not written by the user."""
        raise NotImplementedError("TODO: implement unread_count")

    def mentions(self, user: str, channel: str) -> list[int]:
        """Ids of the user's unread messages that mention "@user", newest first."""
        raise NotImplementedError("TODO: implement mentions")
