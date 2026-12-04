from dojo import eq, run_tests, test, within
from solution import ChatStore, Message


def ids(page: list[Message]) -> list[int]:
    return [m.id for m in page]


def seeded(n: int) -> ChatStore:
    """Messages 1..n in one channel, odd ids by ada and even ids by grace."""
    chat = ChatStore()
    for i in range(1, n + 1):
        chat.post("general", "ada" if i % 2 == 1 else "grace", f"message {i}")
    return chat


def two_channels() -> ChatStore:
    """general holds 1, 3, 9 (5 and 7 were removed); random holds 2, 4, 6, 8, 10."""
    chat = ChatStore()
    for i in range(1, 11):
        chat.post("general" if i % 2 == 1 else "random", "ada", f"m{i}")
    chat.remove(7, "ada")
    chat.remove(5, "ada")
    return chat


def read_state() -> ChatStore:
    """Six messages across general and random, for the read-state tests."""
    chat = ChatStore()
    chat.post("general", "ada", "morning")  # 1
    chat.post("general", "grace", "hi @ada")  # 2
    chat.post("random", "linus", "lunch?")  # 3
    chat.post("general", "linus", "standup in 5")  # 4
    chat.post("general", "ada", "on my way")  # 5
    chat.post("random", "grace", "@ada noodles or pizza?")  # 6
    return chat


# Level 1


def post_ids() -> None:
    chat = ChatStore()
    eq(chat.post("general", "ada", "hi"), 1)
    eq(chat.post("random", "grace", "lunch?"), 2)
    eq(chat.post("general", "linus", "hey"), 3)


def get_message() -> None:
    chat = ChatStore()
    chat.post("general", "ada", "hi")
    chat.post("random", "grace", "lunch?")
    eq(chat.get(1), Message(1, "general", "ada", "hi", False))
    eq(chat.get(2), Message(2, "random", "grace", "lunch?", False))
    eq(chat.get(3), None)


def author_edits() -> None:
    chat = ChatStore()
    chat.post("general", "ada", "hi")
    eq(chat.edit(1, "ada", "hi all"), True, "first edit")
    eq(chat.get(1), Message(1, "general", "ada", "hi all", True))
    eq(chat.edit(1, "ada", "hi everyone"), True, "second edit")
    message = chat.get(1)
    eq(message.text if message else None, "hi everyone")


def only_author() -> None:
    chat = ChatStore()
    chat.post("general", "ada", "hi")
    eq(chat.edit(1, "grace", "hacked"), False, "edit by grace")
    eq(chat.remove(1, "grace"), False, "remove by grace")
    eq(chat.get(1), Message(1, "general", "ada", "hi", False))


def removed_is_gone() -> None:
    chat = ChatStore()
    chat.post("general", "ada", "hi")
    chat.post("general", "ada", "typo")
    eq(chat.remove(2, "ada"), True, "first remove")
    eq(chat.get(2), None, "get after remove")
    eq(chat.edit(2, "ada", "fixed"), False, "edit after remove")
    eq(chat.remove(2, "ada"), False, "second remove")
    other = chat.get(1)
    eq(other.text if other else None, "hi", "the other message")


def unknown_ids() -> None:
    chat = ChatStore()
    eq(chat.get(1), None, "get on an empty store")
    chat.post("general", "ada", "hi")
    eq(chat.get(0), None, "get(0)")
    eq(chat.edit(42, "ada", "x"), False, "edit(42)")
    eq(chat.remove(42, "ada"), False, "remove(42)")


def ids_not_reused() -> None:
    chat = ChatStore()
    chat.post("general", "ada", "one")
    chat.remove(1, "ada")
    eq(chat.post("general", "ada", "two"), 2)


test("L1 post hands out ids from one global counter", post_ids)
test("L1 get returns the stored message", get_message)
test("L1 the author can edit a message", author_edits)
test("L1 only the author can edit or remove", only_author)
test("L1 a removed message is gone", removed_is_gone)
test("L1 unknown ids are rejected", unknown_ids)
test("L1 ids are not reused after a remove", ids_not_reused)


# Level 2


def newest_first() -> None:
    chat = seeded(5)
    eq(ids(chat.history("general", 3)), [5, 4, 3])
    eq(ids(chat.history("general", 10)), [5, 4, 3, 2, 1])
    eq(ids(chat.history("nowhere", 10)), [], "unknown channel")


def before_cursor() -> None:
    chat = seeded(10)
    eq(ids(chat.history("general", 3, before=7)), [6, 5, 4], "before 7")
    eq(ids(chat.history("general", 3, before=3)), [2, 1], "before 3")
    eq(ids(chat.history("general", 3, before=1)), [], "before 1")
    eq(ids(chat.history("general", 3, before=1000)), [10, 9, 8], "before 1000")


def after_cursor() -> None:
    chat = seeded(10)
    eq(ids(chat.history("general", 3, after=0)), [3, 2, 1], "after 0")
    eq(ids(chat.history("general", 3, after=4)), [7, 6, 5], "after 4")
    eq(ids(chat.history("general", 5, after=8)), [10, 9], "after 8")
    eq(ids(chat.history("general", 3, after=10)), [], "after 10")


def limit_clamped() -> None:
    chat = seeded(150)
    eq(ids(chat.history("general", 0)), [150], "limit 0")
    eq(ids(chat.history("general", -5)), [150], "limit -5")
    eq(ids(chat.history("general", 0, after=20)), [21], "limit 0 after 20")
    page = chat.history("general", 250)
    eq(len(page), 100, "limit 250: page size")
    eq([page[0].id, page[99].id], [150, 51], "limit 250: first and last id")


def separate_channels() -> None:
    chat = two_channels()
    eq(ids(chat.history("general", 2)), [9, 3], "general, newest 2")
    eq(ids(chat.history("general", 10)), [9, 3, 1], "general, all")
    eq(ids(chat.history("general", 2, after=1)), [9, 3], "general, after 1")
    eq(ids(chat.history("random", 10, before=8)), [6, 4, 2], "random, before 8")


def any_cursor_id() -> None:
    chat = two_channels()
    eq(ids(chat.history("general", 2, before=7)), [3, 1], "general, before removed 7")
    eq(ids(chat.history("general", 2, after=4)), [9], "general, after random's 4")
    eq(ids(chat.history("random", 2, after=5)), [8, 6], "random, after 5")


def shows_edits() -> None:
    chat = ChatStore()
    chat.post("general", "ada", "hi")
    chat.post("general", "grace", "helo")
    chat.edit(2, "grace", "hello")
    eq(
        chat.history("general", 10),
        [Message(2, "general", "grace", "hello", True), Message(1, "general", "ada", "hi", False)],
    )


def many_pages() -> None:
    chat = seeded(100_000)
    for message_id in range(10, 100_001, 10):
        chat.remove(message_id, "grace")

    def fetch() -> tuple[int, int]:
        state, count, total = 1, 0, 0
        for i in range(10_000):
            state = state * 48271 % 2147483647
            cursor = state % 100_000 + 1
            if i % 2 == 0:
                page = chat.history("general", 25, before=cursor)
            else:
                page = chat.history("general", 25, after=cursor)
            count += len(page)
            total += sum(m.id for m in page)
        return count, total

    eq(within(1000, "10,000 history calls", fetch), (249_993, 12_542_454_813))


test("L2 without a cursor: the newest messages, newest first", newest_first)
test("L2 before: the page just older than the cursor", before_cursor)
test("L2 after: the page just newer than the cursor, still newest first", after_cursor)
test("L2 limit is clamped to 1..100", limit_clamped)
test("L2 channels are separate and removed messages don't count", separate_channels)
test("L2 a cursor can be a removed id or another channel's id", any_cursor_id)
test("L2 history shows the current text and the edited flag", shows_edits)
test("L2 10,000 pages over 100,000 messages", many_pages)


# Level 3


def unread_by_others() -> None:
    chat = read_state()
    eq(chat.unread_count("ada", "general"), 2, "ada in general")
    eq(chat.unread_count("grace", "general"), 3, "grace in general")
    eq(chat.unread_count("linus", "general"), 3, "linus in general")
    eq(chat.unread_count("ada", "random"), 2, "ada in random")
    eq(chat.unread_count("ada", "nowhere"), 0, "unknown channel")


def mark_read_forward_only() -> None:
    chat = read_state()
    chat.mark_read("grace", "general", 4)
    eq(chat.unread_count("grace", "general"), 1, "after reading up to 4")
    chat.mark_read("grace", "general", 2)
    eq(chat.unread_count("grace", "general"), 1, "after marking an older id")
    chat.mark_read("grace", "general", 5)
    eq(chat.unread_count("grace", "general"), 0, "after reading up to 5")
    chat.post("general", "linus", "one more")
    eq(chat.unread_count("grace", "general"), 1, "after a new message")


def per_user_and_channel() -> None:
    chat = read_state()
    chat.mark_read("ada", "general", 5)
    eq(chat.unread_count("ada", "general"), 0, "ada in general")
    eq(chat.unread_count("ada", "random"), 2, "ada in random")
    eq(chat.unread_count("linus", "general"), 3, "linus in general")
    chat.remove(4, "linus")
    eq(chat.unread_count("grace", "general"), 2, "grace after linus removes 4")


def whole_token_mentions() -> None:
    chat = ChatStore()
    texts = [
        "@ada hi",  # 1
        "hey @adam",  # 2
        "@ada_b?",  # 3
        "ping @ada!",  # 4
        "@ada2",  # 5
        "cc @grace and @ada",  # 6
        "@adam, then @ada.",  # 7
        "ada without the at",  # 8
        "@ADA",  # 9
    ]
    for text in texts:
        chat.post("general", "grace", text)
    eq(chat.mentions("ada", "general"), [7, 6, 4, 1], "ada")
    eq(chat.mentions("adam", "general"), [7, 2], "adam")
    eq(chat.mentions("grace", "general"), [], "grace wrote them all")
    eq(chat.mentions("ada", "random"), [], "ada in random")


def mentions_skip() -> None:
    chat = ChatStore()
    chat.post("general", "grace", "@ada can you review?")  # 1
    chat.post("general", "ada", "@ada note to self")  # 2
    chat.post("general", "linus", "@ada ship it")  # 3
    chat.post("general", "grace", "thanks")  # 4
    chat.post("general", "linus", "@ada one more thing")  # 5
    eq(chat.mentions("ada", "general"), [5, 3, 1], "at first")
    chat.mark_read("ada", "general", 1)
    eq(chat.mentions("ada", "general"), [5, 3], "after reading up to 1")
    chat.remove(5, "linus")
    eq(chat.mentions("ada", "general"), [3], "after linus removes 5")
    chat.edit(4, "grace", "thanks @ada")
    eq(chat.mentions("ada", "general"), [4, 3], "after grace edits 4")
    eq(chat.unread_count("ada", "general"), 2, "unread count")


test("L3 unread counts messages by others", unread_by_others)
test("L3 mark_read never moves backwards", mark_read_forward_only)
test("L3 read state is per user and per channel", per_user_and_channel)
test("L3 mentions match @user as a whole token", whole_token_mentions)
test("L3 mentions skip read, removed and own messages", mentions_skip)

run_tests()
