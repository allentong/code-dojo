import java.util.List;
import java.util.Optional;

public class Main extends Dojo {
    static List<Integer> ids(List<Message> page) {
        return page.stream().map(Message::id).toList();
    }

    /** Posts messages 1..n to one channel, odd ids by ada and even ids by grace. */
    static ChatStore seeded(int n) {
        var chat = new ChatStore();
        for (int i = 1; i <= n; i++) {
            chat.post("general", i % 2 == 1 ? "ada" : "grace", "message " + i);
        }
        return chat;
    }

    /** general holds 1, 3, 9 (5 and 7 were removed); random holds 2, 4, 6, 8, 10. */
    static ChatStore twoChannels() {
        var chat = new ChatStore();
        for (int i = 1; i <= 10; i++) {
            chat.post(i % 2 == 1 ? "general" : "random", "ada", "m" + i);
        }
        chat.remove(7, "ada");
        chat.remove(5, "ada");
        return chat;
    }

    /** Six messages across general and random, for the read-state tests. */
    static ChatStore readState() {
        var chat = new ChatStore();
        chat.post("general", "ada", "morning"); // 1
        chat.post("general", "grace", "hi @ada"); // 2
        chat.post("random", "linus", "lunch?"); // 3
        chat.post("general", "linus", "standup in 5"); // 4
        chat.post("general", "ada", "on my way"); // 5
        chat.post("random", "grace", "@ada noodles or pizza?"); // 6
        return chat;
    }

    public static void main(String[] args) {
        // Level 1

        test("L1 post hands out ids from one global counter", () -> {
            var chat = new ChatStore();
            eq(chat.post("general", "ada", "hi"), 1);
            eq(chat.post("random", "grace", "lunch?"), 2);
            eq(chat.post("general", "linus", "hey"), 3);
        });
        test("L1 get returns the stored message", () -> {
            var chat = new ChatStore();
            chat.post("general", "ada", "hi");
            chat.post("random", "grace", "lunch?");
            eq(chat.get(1), Optional.of(new Message(1, "general", "ada", "hi", false)));
            eq(chat.get(2), Optional.of(new Message(2, "random", "grace", "lunch?", false)));
            eq(chat.get(3), Optional.empty());
        });
        test("L1 the author can edit a message", () -> {
            var chat = new ChatStore();
            chat.post("general", "ada", "hi");
            eq("first edit", chat.edit(1, "ada", "hi all"), true);
            eq(chat.get(1), Optional.of(new Message(1, "general", "ada", "hi all", true)));
            eq("second edit", chat.edit(1, "ada", "hi everyone"), true);
            eq(chat.get(1).map(Message::text), Optional.of("hi everyone"));
        });
        test("L1 only the author can edit or remove", () -> {
            var chat = new ChatStore();
            chat.post("general", "ada", "hi");
            eq("edit by grace", chat.edit(1, "grace", "hacked"), false);
            eq("remove by grace", chat.remove(1, "grace"), false);
            eq(chat.get(1), Optional.of(new Message(1, "general", "ada", "hi", false)));
        });
        test("L1 a removed message is gone", () -> {
            var chat = new ChatStore();
            chat.post("general", "ada", "hi");
            chat.post("general", "ada", "typo");
            eq("first remove", chat.remove(2, "ada"), true);
            eq("get after remove", chat.get(2), Optional.empty());
            eq("edit after remove", chat.edit(2, "ada", "fixed"), false);
            eq("second remove", chat.remove(2, "ada"), false);
            eq("the other message", chat.get(1).map(Message::text), Optional.of("hi"));
        });
        test("L1 unknown ids are rejected", () -> {
            var chat = new ChatStore();
            eq("get on an empty store", chat.get(1), Optional.empty());
            chat.post("general", "ada", "hi");
            eq("get(0)", chat.get(0), Optional.empty());
            eq("edit(42)", chat.edit(42, "ada", "x"), false);
            eq("remove(42)", chat.remove(42, "ada"), false);
        });
        test("L1 ids are not reused after a remove", () -> {
            var chat = new ChatStore();
            chat.post("general", "ada", "one");
            chat.remove(1, "ada");
            eq(chat.post("general", "ada", "two"), 2);
        });

        // Level 2

        test("L2 without a cursor: the newest messages, newest first", () -> {
            var chat = seeded(5);
            eq(ids(chat.history("general", 3, Cursor.latest())), List.of(5, 4, 3));
            eq(ids(chat.history("general", 10, Cursor.latest())), List.of(5, 4, 3, 2, 1));
            eq("unknown channel", ids(chat.history("nowhere", 10, Cursor.latest())), List.of());
        });
        test("L2 before: the page just older than the cursor", () -> {
            var chat = seeded(10);
            eq("before 7", ids(chat.history("general", 3, Cursor.before(7))), List.of(6, 5, 4));
            eq("before 3", ids(chat.history("general", 3, Cursor.before(3))), List.of(2, 1));
            eq("before 1", ids(chat.history("general", 3, Cursor.before(1))), List.of());
            eq("before 1000", ids(chat.history("general", 3, Cursor.before(1000))), List.of(10, 9, 8));
        });
        test("L2 after: the page just newer than the cursor, still newest first", () -> {
            var chat = seeded(10);
            eq("after 0", ids(chat.history("general", 3, Cursor.after(0))), List.of(3, 2, 1));
            eq("after 4", ids(chat.history("general", 3, Cursor.after(4))), List.of(7, 6, 5));
            eq("after 8", ids(chat.history("general", 5, Cursor.after(8))), List.of(10, 9));
            eq("after 10", ids(chat.history("general", 3, Cursor.after(10))), List.of());
        });
        test("L2 limit is clamped to 1..100", () -> {
            var chat = seeded(150);
            eq("limit 0", ids(chat.history("general", 0, Cursor.latest())), List.of(150));
            eq("limit -5", ids(chat.history("general", -5, Cursor.latest())), List.of(150));
            eq("limit 0 after 20", ids(chat.history("general", 0, Cursor.after(20))), List.of(21));
            var page = chat.history("general", 250, Cursor.latest());
            eq("limit 250: page size", page.size(), 100);
            eq("limit 250: first and last id", List.of(page.get(0).id(), page.get(99).id()), List.of(150, 51));
        });
        test("L2 channels are separate and removed messages don't count", () -> {
            var chat = twoChannels();
            eq("general, newest 2", ids(chat.history("general", 2, Cursor.latest())), List.of(9, 3));
            eq("general, all", ids(chat.history("general", 10, Cursor.latest())), List.of(9, 3, 1));
            eq("general, after 1", ids(chat.history("general", 2, Cursor.after(1))), List.of(9, 3));
            eq("random, before 8", ids(chat.history("random", 10, Cursor.before(8))), List.of(6, 4, 2));
        });
        test("L2 a cursor can be a removed id or another channel's id", () -> {
            var chat = twoChannels();
            eq("general, before removed 7", ids(chat.history("general", 2, Cursor.before(7))), List.of(3, 1));
            eq("general, after random's 4", ids(chat.history("general", 2, Cursor.after(4))), List.of(9));
            eq("random, after 5", ids(chat.history("random", 2, Cursor.after(5))), List.of(8, 6));
        });
        test("L2 history shows the current text and the edited flag", () -> {
            var chat = new ChatStore();
            chat.post("general", "ada", "hi");
            chat.post("general", "grace", "helo");
            chat.edit(2, "grace", "hello");
            eq(chat.history("general", 10, Cursor.latest()), List.of(
                    new Message(2, "general", "grace", "hello", true),
                    new Message(1, "general", "ada", "hi", false)));
        });
        test("L2 10,000 pages over 100,000 messages", () -> {
            var chat = seeded(100_000);
            for (int id = 10; id <= 100_000; id += 10) {
                chat.remove(id, "grace");
            }
            long[] totals = new long[2];
            within(1000, "10,000 history calls", () -> {
                long state = 1;
                for (int i = 0; i < 10_000; i++) {
                    state = state * 48271 % 2147483647;
                    int id = (int) (state % 100_000) + 1;
                    var cursor = i % 2 == 0 ? Cursor.before(id) : Cursor.after(id);
                    for (Message m : chat.history("general", 25, cursor)) {
                        totals[0]++;
                        totals[1] += m.id();
                    }
                }
            });
            eq("count", totals[0], 249_993L);
            eq("sum", totals[1], 12_542_454_813L);
        });

        // Level 3

        test("L3 unread counts messages by others", () -> {
            var chat = readState();
            eq("ada in general", chat.unreadCount("ada", "general"), 2);
            eq("grace in general", chat.unreadCount("grace", "general"), 3);
            eq("linus in general", chat.unreadCount("linus", "general"), 3);
            eq("ada in random", chat.unreadCount("ada", "random"), 2);
            eq("unknown channel", chat.unreadCount("ada", "nowhere"), 0);
        });
        test("L3 markRead never moves backwards", () -> {
            var chat = readState();
            chat.markRead("grace", "general", 4);
            eq("after reading up to 4", chat.unreadCount("grace", "general"), 1);
            chat.markRead("grace", "general", 2);
            eq("after marking an older id", chat.unreadCount("grace", "general"), 1);
            chat.markRead("grace", "general", 5);
            eq("after reading up to 5", chat.unreadCount("grace", "general"), 0);
            chat.post("general", "linus", "one more");
            eq("after a new message", chat.unreadCount("grace", "general"), 1);
        });
        test("L3 read state is per user and per channel", () -> {
            var chat = readState();
            chat.markRead("ada", "general", 5);
            eq("ada in general", chat.unreadCount("ada", "general"), 0);
            eq("ada in random", chat.unreadCount("ada", "random"), 2);
            eq("linus in general", chat.unreadCount("linus", "general"), 3);
            chat.remove(4, "linus");
            eq("grace after linus removes 4", chat.unreadCount("grace", "general"), 2);
        });
        test("L3 mentions match @user as a whole token", () -> {
            var chat = new ChatStore();
            var texts = List.of(
                    "@ada hi", // 1
                    "hey @adam", // 2
                    "@ada_b?", // 3
                    "ping @ada!", // 4
                    "@ada2", // 5
                    "cc @grace and @ada", // 6
                    "@adam, then @ada.", // 7
                    "ada without the at", // 8
                    "@ADA"); // 9
            for (String text : texts) {
                chat.post("general", "grace", text);
            }
            eq("ada", chat.mentions("ada", "general"), List.of(7, 6, 4, 1));
            eq("adam", chat.mentions("adam", "general"), List.of(7, 2));
            eq("grace wrote them all", chat.mentions("grace", "general"), List.of());
            eq("ada in random", chat.mentions("ada", "random"), List.of());
        });
        test("L3 mentions skip read, removed and own messages", () -> {
            var chat = new ChatStore();
            chat.post("general", "grace", "@ada can you review?"); // 1
            chat.post("general", "ada", "@ada note to self"); // 2
            chat.post("general", "linus", "@ada ship it"); // 3
            chat.post("general", "grace", "thanks"); // 4
            chat.post("general", "linus", "@ada one more thing"); // 5
            eq("at first", chat.mentions("ada", "general"), List.of(5, 3, 1));
            chat.markRead("ada", "general", 1);
            eq("after reading up to 1", chat.mentions("ada", "general"), List.of(5, 3));
            chat.remove(5, "linus");
            eq("after linus removes 5", chat.mentions("ada", "general"), List.of(3));
            chat.edit(4, "grace", "thanks @ada");
            eq("after grace edits 4", chat.mentions("ada", "general"), List.of(4, 3));
            eq("unread count", chat.unreadCount("ada", "general"), 2);
        });

        runTests();
    }
}
