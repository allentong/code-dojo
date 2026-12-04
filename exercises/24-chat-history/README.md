# Chat history API

A chat app keeps the messages of every channel in one store. Build that store in three levels. Each level adds methods to the same API, and the tests of earlier levels keep running.

Message ids come from one counter that starts at 1 and is shared by all channels. An id is never reused, even after its message is removed.

In Haskell the store is a pure value. Every function that changes it returns the new store, paired with the result when there is one.

## Level 1: post, edit, remove

A message has an `id`, a `channel`, an `author`, its `text` and an `edited` flag.

- `post(channel, author, text)` stores a new message with `edited` false and returns its id.
- `edit(id, author, text)` replaces the text and sets `edited` to true. Only the author can edit. It returns false and changes nothing if the id is unknown, the message was removed, or `author` didn't write it.
- `remove(id, author)` deletes the message. It follows the same rules as `edit`.
- `get(id)` returns the message, or nothing if the id is unknown or removed.

A removed message is gone. No method returns it again.

```
post("general", "ada", "hi")       -> 1
post("random", "grace", "lunch?")  -> 2
edit(1, "grace", "hacked")         -> false   grace didn't write it
edit(1, "ada", "hi all")           -> true
get(1)                             -> {id 1, channel "general", author "ada", text "hi all", edited true}
remove(1, "ada")                   -> true
get(1)                             -> nothing
post("general", "ada", "back")     -> 3
```

## Level 2: pagination

`history(channel, limit, cursor)` returns one page of a channel's messages, always newest first. The cursor is optional: none, `before` an id, or `after` an id. Each starter shows how to pass it.

| Cursor | Page |
|---|---|
| none | the newest `limit` messages |
| before `b` | the newest `limit` messages with id < `b` |
| after `a` | the oldest `limit` messages with id > `a` |

- Clamp `limit` to 1..100, so 0 or a negative limit means 1 and 250 means 100.
- Removed messages never appear and don't count toward the limit.
- A cursor is only a number to compare ids with. It can be a removed id or an id from another channel.
- An unknown channel has an empty history.

With messages 1 to 10 in `general`:

```
history("general", 3)             -> [10, 9, 8]
history("general", 3, before 7)   -> [6, 5, 4]
history("general", 3, after 4)    -> [7, 6, 5]
history("general", 5, after 8)    -> [10, 9]
history("general", 3, after 10)   -> []
```

One test posts 100,000 messages to one channel, then fetches 10,000 pages with cursors. Scanning the whole channel on every call is too slow. Keep each channel's ids in ascending order and binary-search for the cursor.

## Level 3: read state

- `markRead(user, channel, id)` records that `user` has read `channel` up to `id`. It never moves backwards, so marking an older id than the current one changes nothing.
- `unreadCount(user, channel)` counts the user's unread messages in the channel. A message is unread if its id is above the user's last read id, it isn't removed, and the user didn't write it. A user who never called `markRead` has read nothing.
- `mentions(user, channel)` returns the ids of the user's unread messages whose current text mentions the user, newest first. Unread means the same as in `unreadCount`.

A text mentions `ada` when it contains `@ada` followed by the end of the text or by a character that isn't an ASCII letter, digit or underscore. Matching is case-sensitive. Check every `@ada` in the text, not only the first.

| Text | Mentions `ada`? |
|---|---|
| `"@ada hi"` | yes |
| `"ping @ada!"` | yes |
| `"@adam, then @ada."` | yes, the second one |
| `"hey @adam"` | no |
| `"@ada_b"` or `"@ada2"` | no |
| `"@ADA"` | no |
