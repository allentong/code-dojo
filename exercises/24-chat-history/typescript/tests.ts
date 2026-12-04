import { eq, run, test, within } from "./dojo.js";
import { ChatStore, type Message } from "./solution.js";

const ids = (page: Message[]) => page.map((m) => m.id);

/** Posts messages 1..n to one channel, odd ids by ada and even ids by grace. */
function seeded(n: number): ChatStore {
  const chat = new ChatStore();
  for (let i = 1; i <= n; i++) chat.post("general", i % 2 === 1 ? "ada" : "grace", `message ${i}`);
  return chat;
}

/** general holds 1, 3, 9 (5 and 7 were removed); random holds 2, 4, 6, 8, 10. */
function twoChannels(): ChatStore {
  const chat = new ChatStore();
  for (let i = 1; i <= 10; i++) chat.post(i % 2 === 1 ? "general" : "random", "ada", `m${i}`);
  chat.remove(7, "ada");
  chat.remove(5, "ada");
  return chat;
}

/** Six messages across general and random, for the read-state tests. */
function readState(): ChatStore {
  const chat = new ChatStore();
  chat.post("general", "ada", "morning"); // 1
  chat.post("general", "grace", "hi @ada"); // 2
  chat.post("random", "linus", "lunch?"); // 3
  chat.post("general", "linus", "standup in 5"); // 4
  chat.post("general", "ada", "on my way"); // 5
  chat.post("random", "grace", "@ada noodles or pizza?"); // 6
  return chat;
}

// Level 1

test("L1 post hands out ids from one global counter", () => {
  const chat = new ChatStore();
  eq(chat.post("general", "ada", "hi"), 1);
  eq(chat.post("random", "grace", "lunch?"), 2);
  eq(chat.post("general", "linus", "hey"), 3);
});

test("L1 get returns the stored message", () => {
  const chat = new ChatStore();
  chat.post("general", "ada", "hi");
  chat.post("random", "grace", "lunch?");
  eq(chat.get(1), { id: 1, channel: "general", author: "ada", text: "hi", edited: false });
  eq(chat.get(2), { id: 2, channel: "random", author: "grace", text: "lunch?", edited: false });
  eq(chat.get(3), undefined);
});

test("L1 the author can edit a message", () => {
  const chat = new ChatStore();
  chat.post("general", "ada", "hi");
  eq(chat.edit(1, "ada", "hi all"), true, "first edit");
  eq(chat.get(1), { id: 1, channel: "general", author: "ada", text: "hi all", edited: true });
  eq(chat.edit(1, "ada", "hi everyone"), true, "second edit");
  eq(chat.get(1)?.text, "hi everyone");
});

test("L1 only the author can edit or remove", () => {
  const chat = new ChatStore();
  chat.post("general", "ada", "hi");
  eq(chat.edit(1, "grace", "hacked"), false, "edit by grace");
  eq(chat.remove(1, "grace"), false, "remove by grace");
  eq(chat.get(1), { id: 1, channel: "general", author: "ada", text: "hi", edited: false });
});

test("L1 a removed message is gone", () => {
  const chat = new ChatStore();
  chat.post("general", "ada", "hi");
  chat.post("general", "ada", "typo");
  eq(chat.remove(2, "ada"), true, "first remove");
  eq(chat.get(2), undefined, "get after remove");
  eq(chat.edit(2, "ada", "fixed"), false, "edit after remove");
  eq(chat.remove(2, "ada"), false, "second remove");
  eq(chat.get(1)?.text, "hi", "the other message");
});

test("L1 unknown ids are rejected", () => {
  const chat = new ChatStore();
  eq(chat.get(1), undefined, "get on an empty store");
  chat.post("general", "ada", "hi");
  eq(chat.get(0), undefined, "get(0)");
  eq(chat.edit(42, "ada", "x"), false, "edit(42)");
  eq(chat.remove(42, "ada"), false, "remove(42)");
});

test("L1 ids are not reused after a remove", () => {
  const chat = new ChatStore();
  chat.post("general", "ada", "one");
  chat.remove(1, "ada");
  eq(chat.post("general", "ada", "two"), 2);
});

// Level 2

test("L2 without a cursor: the newest messages, newest first", () => {
  const chat = seeded(5);
  eq(ids(chat.history("general", 3)), [5, 4, 3]);
  eq(ids(chat.history("general", 10)), [5, 4, 3, 2, 1]);
  eq(ids(chat.history("nowhere", 10)), [], "unknown channel");
});

test("L2 before: the page just older than the cursor", () => {
  const chat = seeded(10);
  eq(ids(chat.history("general", 3, { before: 7 })), [6, 5, 4], "before 7");
  eq(ids(chat.history("general", 3, { before: 3 })), [2, 1], "before 3");
  eq(ids(chat.history("general", 3, { before: 1 })), [], "before 1");
  eq(ids(chat.history("general", 3, { before: 1000 })), [10, 9, 8], "before 1000");
});

test("L2 after: the page just newer than the cursor, still newest first", () => {
  const chat = seeded(10);
  eq(ids(chat.history("general", 3, { after: 0 })), [3, 2, 1], "after 0");
  eq(ids(chat.history("general", 3, { after: 4 })), [7, 6, 5], "after 4");
  eq(ids(chat.history("general", 5, { after: 8 })), [10, 9], "after 8");
  eq(ids(chat.history("general", 3, { after: 10 })), [], "after 10");
});

test("L2 limit is clamped to 1..100", () => {
  const chat = seeded(150);
  eq(ids(chat.history("general", 0)), [150], "limit 0");
  eq(ids(chat.history("general", -5)), [150], "limit -5");
  eq(ids(chat.history("general", 0, { after: 20 })), [21], "limit 0 after 20");
  const page = chat.history("general", 250);
  eq(page.length, 100, "limit 250: page size");
  eq([page[0].id, page[99].id], [150, 51], "limit 250: first and last id");
});

test("L2 channels are separate and removed messages don't count", () => {
  const chat = twoChannels();
  eq(ids(chat.history("general", 2)), [9, 3], "general, newest 2");
  eq(ids(chat.history("general", 10)), [9, 3, 1], "general, all");
  eq(ids(chat.history("general", 2, { after: 1 })), [9, 3], "general, after 1");
  eq(ids(chat.history("random", 10, { before: 8 })), [6, 4, 2], "random, before 8");
});

test("L2 a cursor can be a removed id or another channel's id", () => {
  const chat = twoChannels();
  eq(ids(chat.history("general", 2, { before: 7 })), [3, 1], "general, before removed 7");
  eq(ids(chat.history("general", 2, { after: 4 })), [9], "general, after random's 4");
  eq(ids(chat.history("random", 2, { after: 5 })), [8, 6], "random, after 5");
});

test("L2 history shows the current text and the edited flag", () => {
  const chat = new ChatStore();
  chat.post("general", "ada", "hi");
  chat.post("general", "grace", "helo");
  chat.edit(2, "grace", "hello");
  eq(chat.history("general", 10), [
    { id: 2, channel: "general", author: "grace", text: "hello", edited: true },
    { id: 1, channel: "general", author: "ada", text: "hi", edited: false },
  ]);
});

test("L2 10,000 pages over 100,000 messages", () => {
  const chat = seeded(100_000);
  for (let id = 10; id <= 100_000; id += 10) chat.remove(id, "grace");
  const totals = within(1000, "10,000 history calls", () => {
    let state = 1;
    let count = 0;
    let sum = 0;
    for (let i = 0; i < 10_000; i++) {
      state = (state * 48271) % 2147483647;
      const id = (state % 100_000) + 1;
      const page = i % 2 === 0 ? chat.history("general", 25, { before: id }) : chat.history("general", 25, { after: id });
      count += page.length;
      for (const m of page) sum += m.id;
    }
    return { count, sum };
  });
  eq(totals, { count: 249_993, sum: 12_542_454_813 });
});

// Level 3

test("L3 unread counts messages by others", () => {
  const chat = readState();
  eq(chat.unreadCount("ada", "general"), 2, "ada in general");
  eq(chat.unreadCount("grace", "general"), 3, "grace in general");
  eq(chat.unreadCount("linus", "general"), 3, "linus in general");
  eq(chat.unreadCount("ada", "random"), 2, "ada in random");
  eq(chat.unreadCount("ada", "nowhere"), 0, "unknown channel");
});

test("L3 markRead never moves backwards", () => {
  const chat = readState();
  chat.markRead("grace", "general", 4);
  eq(chat.unreadCount("grace", "general"), 1, "after reading up to 4");
  chat.markRead("grace", "general", 2);
  eq(chat.unreadCount("grace", "general"), 1, "after marking an older id");
  chat.markRead("grace", "general", 5);
  eq(chat.unreadCount("grace", "general"), 0, "after reading up to 5");
  chat.post("general", "linus", "one more");
  eq(chat.unreadCount("grace", "general"), 1, "after a new message");
});

test("L3 read state is per user and per channel", () => {
  const chat = readState();
  chat.markRead("ada", "general", 5);
  eq(chat.unreadCount("ada", "general"), 0, "ada in general");
  eq(chat.unreadCount("ada", "random"), 2, "ada in random");
  eq(chat.unreadCount("linus", "general"), 3, "linus in general");
  chat.remove(4, "linus");
  eq(chat.unreadCount("grace", "general"), 2, "grace after linus removes 4");
});

test("L3 mentions match @user as a whole token", () => {
  const chat = new ChatStore();
  const texts = [
    "@ada hi", // 1
    "hey @adam", // 2
    "@ada_b?", // 3
    "ping @ada!", // 4
    "@ada2", // 5
    "cc @grace and @ada", // 6
    "@adam, then @ada.", // 7
    "ada without the at", // 8
    "@ADA", // 9
  ];
  for (const text of texts) chat.post("general", "grace", text);
  eq(chat.mentions("ada", "general"), [7, 6, 4, 1], "ada");
  eq(chat.mentions("adam", "general"), [7, 2], "adam");
  eq(chat.mentions("grace", "general"), [], "grace wrote them all");
  eq(chat.mentions("ada", "random"), [], "ada in random");
});

test("L3 mentions skip read, removed and own messages", () => {
  const chat = new ChatStore();
  chat.post("general", "grace", "@ada can you review?"); // 1
  chat.post("general", "ada", "@ada note to self"); // 2
  chat.post("general", "linus", "@ada ship it"); // 3
  chat.post("general", "grace", "thanks"); // 4
  chat.post("general", "linus", "@ada one more thing"); // 5
  eq(chat.mentions("ada", "general"), [5, 3, 1], "at first");
  chat.markRead("ada", "general", 1);
  eq(chat.mentions("ada", "general"), [5, 3], "after reading up to 1");
  chat.remove(5, "linus");
  eq(chat.mentions("ada", "general"), [3], "after linus removes 5");
  chat.edit(4, "grace", "thanks @ada");
  eq(chat.mentions("ada", "general"), [4, 3], "after grace edits 4");
  eq(chat.unreadCount("ada", "general"), 2, "unread count");
});

await run();
