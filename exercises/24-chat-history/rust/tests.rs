mod dojo;
mod solution;

use dojo::*;
use solution::*;

fn ids(page: &[&Message]) -> Vec<u64> {
    page.iter().map(|m| m.id).collect()
}

fn message(id: u64, channel: &str, author: &str, text: &str, edited: bool) -> Message {
    Message {
        id,
        channel: channel.to_string(),
        author: author.to_string(),
        text: text.to_string(),
        edited,
    }
}

/// Posts messages 1..=n to one channel, odd ids by ada and even ids by grace.
fn seeded(n: u64) -> ChatStore {
    let mut chat = ChatStore::new();
    for i in 1..=n {
        chat.post("general", if i % 2 == 1 { "ada" } else { "grace" }, &format!("message {i}"));
    }
    chat
}

/// general holds 1, 3, 9 (5 and 7 were removed); random holds 2, 4, 6, 8, 10.
fn two_channels() -> ChatStore {
    let mut chat = ChatStore::new();
    for i in 1..=10 {
        chat.post(if i % 2 == 1 { "general" } else { "random" }, "ada", &format!("m{i}"));
    }
    chat.remove(7, "ada");
    chat.remove(5, "ada");
    chat
}

/// Six messages across general and random, for the read-state tests.
fn read_state() -> ChatStore {
    let mut chat = ChatStore::new();
    chat.post("general", "ada", "morning"); // 1
    chat.post("general", "grace", "hi @ada"); // 2
    chat.post("random", "linus", "lunch?"); // 3
    chat.post("general", "linus", "standup in 5"); // 4
    chat.post("general", "ada", "on my way"); // 5
    chat.post("random", "grace", "@ada noodles or pizza?"); // 6
    chat
}

fn main() {
    let mut t = Suite::new();

    // Level 1

    t.test("L1 post hands out ids from one global counter", || {
        let mut chat = ChatStore::new();
        eq(chat.post("general", "ada", "hi"), 1);
        eq(chat.post("random", "grace", "lunch?"), 2);
        eq(chat.post("general", "linus", "hey"), 3);
    });
    t.test("L1 get returns the stored message", || {
        let mut chat = ChatStore::new();
        chat.post("general", "ada", "hi");
        chat.post("random", "grace", "lunch?");
        eq(chat.get(1), Some(&message(1, "general", "ada", "hi", false)));
        eq(chat.get(2), Some(&message(2, "random", "grace", "lunch?", false)));
        eq(chat.get(3), None);
    });
    t.test("L1 the author can edit a message", || {
        let mut chat = ChatStore::new();
        chat.post("general", "ada", "hi");
        eq_msg("first edit", chat.edit(1, "ada", "hi all"), true);
        eq(chat.get(1), Some(&message(1, "general", "ada", "hi all", true)));
        eq_msg("second edit", chat.edit(1, "ada", "hi everyone"), true);
        eq(chat.get(1).map(|m| m.text.as_str()), Some("hi everyone"));
    });
    t.test("L1 only the author can edit or remove", || {
        let mut chat = ChatStore::new();
        chat.post("general", "ada", "hi");
        eq_msg("edit by grace", chat.edit(1, "grace", "hacked"), false);
        eq_msg("remove by grace", chat.remove(1, "grace"), false);
        eq(chat.get(1), Some(&message(1, "general", "ada", "hi", false)));
    });
    t.test("L1 a removed message is gone", || {
        let mut chat = ChatStore::new();
        chat.post("general", "ada", "hi");
        chat.post("general", "ada", "typo");
        eq_msg("first remove", chat.remove(2, "ada"), true);
        eq_msg("get after remove", chat.get(2), None);
        eq_msg("edit after remove", chat.edit(2, "ada", "fixed"), false);
        eq_msg("second remove", chat.remove(2, "ada"), false);
        eq_msg("the other message", chat.get(1).map(|m| m.text.as_str()), Some("hi"));
    });
    t.test("L1 unknown ids are rejected", || {
        let mut chat = ChatStore::new();
        eq_msg("get on an empty store", chat.get(1), None);
        chat.post("general", "ada", "hi");
        eq_msg("get(0)", chat.get(0), None);
        eq_msg("edit(42)", chat.edit(42, "ada", "x"), false);
        eq_msg("remove(42)", chat.remove(42, "ada"), false);
    });
    t.test("L1 ids are not reused after a remove", || {
        let mut chat = ChatStore::new();
        chat.post("general", "ada", "one");
        chat.remove(1, "ada");
        eq(chat.post("general", "ada", "two"), 2);
    });

    // Level 2

    t.test("L2 without a cursor: the newest messages, newest first", || {
        let chat = seeded(5);
        eq(ids(&chat.history("general", 3, Cursor::Latest)), vec![5, 4, 3]);
        eq(ids(&chat.history("general", 10, Cursor::Latest)), vec![5, 4, 3, 2, 1]);
        eq_msg("unknown channel", ids(&chat.history("nowhere", 10, Cursor::Latest)), vec![]);
    });
    t.test("L2 before: the page just older than the cursor", || {
        let chat = seeded(10);
        eq_msg("before 7", ids(&chat.history("general", 3, Cursor::Before(7))), vec![6, 5, 4]);
        eq_msg("before 3", ids(&chat.history("general", 3, Cursor::Before(3))), vec![2, 1]);
        eq_msg("before 1", ids(&chat.history("general", 3, Cursor::Before(1))), vec![]);
        eq_msg("before 1000", ids(&chat.history("general", 3, Cursor::Before(1000))), vec![10, 9, 8]);
    });
    t.test("L2 after: the page just newer than the cursor, still newest first", || {
        let chat = seeded(10);
        eq_msg("after 0", ids(&chat.history("general", 3, Cursor::After(0))), vec![3, 2, 1]);
        eq_msg("after 4", ids(&chat.history("general", 3, Cursor::After(4))), vec![7, 6, 5]);
        eq_msg("after 8", ids(&chat.history("general", 5, Cursor::After(8))), vec![10, 9]);
        eq_msg("after 10", ids(&chat.history("general", 3, Cursor::After(10))), vec![]);
    });
    t.test("L2 limit is clamped to 1..100", || {
        let chat = seeded(150);
        eq_msg("limit 0", ids(&chat.history("general", 0, Cursor::Latest)), vec![150]);
        eq_msg("limit -5", ids(&chat.history("general", -5, Cursor::Latest)), vec![150]);
        eq_msg("limit 0 after 20", ids(&chat.history("general", 0, Cursor::After(20))), vec![21]);
        let page = chat.history("general", 250, Cursor::Latest);
        eq_msg("limit 250: page size", page.len(), 100);
        eq_msg("limit 250: first and last id", (page[0].id, page[99].id), (150, 51));
    });
    t.test("L2 channels are separate and removed messages don't count", || {
        let chat = two_channels();
        eq_msg("general, newest 2", ids(&chat.history("general", 2, Cursor::Latest)), vec![9, 3]);
        eq_msg("general, all", ids(&chat.history("general", 10, Cursor::Latest)), vec![9, 3, 1]);
        eq_msg("general, after 1", ids(&chat.history("general", 2, Cursor::After(1))), vec![9, 3]);
        eq_msg("random, before 8", ids(&chat.history("random", 10, Cursor::Before(8))), vec![6, 4, 2]);
    });
    t.test("L2 a cursor can be a removed id or another channel's id", || {
        let chat = two_channels();
        eq_msg("general, before removed 7", ids(&chat.history("general", 2, Cursor::Before(7))), vec![3, 1]);
        eq_msg("general, after random's 4", ids(&chat.history("general", 2, Cursor::After(4))), vec![9]);
        eq_msg("random, after 5", ids(&chat.history("random", 2, Cursor::After(5))), vec![8, 6]);
    });
    t.test("L2 history shows the current text and the edited flag", || {
        let mut chat = ChatStore::new();
        chat.post("general", "ada", "hi");
        chat.post("general", "grace", "helo");
        chat.edit(2, "grace", "hello");
        eq(
            chat.history("general", 10, Cursor::Latest),
            vec![
                &message(2, "general", "grace", "hello", true),
                &message(1, "general", "ada", "hi", false),
            ],
        );
    });
    t.test("L2 10,000 pages over 100,000 messages", || {
        let mut chat = seeded(100_000);
        for id in (10..=100_000).step_by(10) {
            chat.remove(id, "grace");
        }
        let totals = within(1000, "10,000 history calls", || {
            let (mut state, mut count, mut sum) = (1u64, 0usize, 0u64);
            for i in 0..10_000 {
                state = state * 48_271 % 2_147_483_647;
                let id = state % 100_000 + 1;
                let cursor = if i % 2 == 0 { Cursor::Before(id) } else { Cursor::After(id) };
                let page = chat.history("general", 25, cursor);
                count += page.len();
                sum += page.iter().map(|m| m.id).sum::<u64>();
            }
            (count, sum)
        });
        eq(totals, (249_993, 12_542_454_813));
    });

    // Level 3

    t.test("L3 unread counts messages by others", || {
        let chat = read_state();
        eq_msg("ada in general", chat.unread_count("ada", "general"), 2);
        eq_msg("grace in general", chat.unread_count("grace", "general"), 3);
        eq_msg("linus in general", chat.unread_count("linus", "general"), 3);
        eq_msg("ada in random", chat.unread_count("ada", "random"), 2);
        eq_msg("unknown channel", chat.unread_count("ada", "nowhere"), 0);
    });
    t.test("L3 mark_read never moves backwards", || {
        let mut chat = read_state();
        chat.mark_read("grace", "general", 4);
        eq_msg("after reading up to 4", chat.unread_count("grace", "general"), 1);
        chat.mark_read("grace", "general", 2);
        eq_msg("after marking an older id", chat.unread_count("grace", "general"), 1);
        chat.mark_read("grace", "general", 5);
        eq_msg("after reading up to 5", chat.unread_count("grace", "general"), 0);
        chat.post("general", "linus", "one more");
        eq_msg("after a new message", chat.unread_count("grace", "general"), 1);
    });
    t.test("L3 read state is per user and per channel", || {
        let mut chat = read_state();
        chat.mark_read("ada", "general", 5);
        eq_msg("ada in general", chat.unread_count("ada", "general"), 0);
        eq_msg("ada in random", chat.unread_count("ada", "random"), 2);
        eq_msg("linus in general", chat.unread_count("linus", "general"), 3);
        chat.remove(4, "linus");
        eq_msg("grace after linus removes 4", chat.unread_count("grace", "general"), 2);
    });
    t.test("L3 mentions match @user as a whole token", || {
        let mut chat = ChatStore::new();
        let texts = [
            "@ada hi",             // 1
            "hey @adam",           // 2
            "@ada_b?",             // 3
            "ping @ada!",          // 4
            "@ada2",               // 5
            "cc @grace and @ada",  // 6
            "@adam, then @ada.",   // 7
            "ada without the at",  // 8
            "@ADA",                // 9
        ];
        for text in texts {
            chat.post("general", "grace", text);
        }
        eq_msg("ada", chat.mentions("ada", "general"), vec![7, 6, 4, 1]);
        eq_msg("adam", chat.mentions("adam", "general"), vec![7, 2]);
        eq_msg("grace wrote them all", chat.mentions("grace", "general"), vec![]);
        eq_msg("ada in random", chat.mentions("ada", "random"), vec![]);
    });
    t.test("L3 mentions skip read, removed and own messages", || {
        let mut chat = ChatStore::new();
        chat.post("general", "grace", "@ada can you review?"); // 1
        chat.post("general", "ada", "@ada note to self"); // 2
        chat.post("general", "linus", "@ada ship it"); // 3
        chat.post("general", "grace", "thanks"); // 4
        chat.post("general", "linus", "@ada one more thing"); // 5
        eq_msg("at first", chat.mentions("ada", "general"), vec![5, 3, 1]);
        chat.mark_read("ada", "general", 1);
        eq_msg("after reading up to 1", chat.mentions("ada", "general"), vec![5, 3]);
        chat.remove(5, "linus");
        eq_msg("after linus removes 5", chat.mentions("ada", "general"), vec![3]);
        chat.edit(4, "grace", "thanks @ada");
        eq_msg("after grace edits 4", chat.mentions("ada", "general"), vec![4, 3]);
        eq_msg("unread count", chat.unread_count("ada", "general"), 2);
    });

    t.run();
}
