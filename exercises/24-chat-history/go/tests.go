package main

import "fmt"

func ids(page []Message) []int {
	out := []int{}
	for _, m := range page {
		out = append(out, m.ID)
	}
	return out
}

// seeded posts messages 1..n to one channel, odd ids by ada and even ids by grace.
func seeded(n int) *ChatStore {
	s := NewChatStore()
	for i := 1; i <= n; i++ {
		author := "grace"
		if i%2 == 1 {
			author = "ada"
		}
		s.Post("general", author, fmt.Sprintf("message %d", i))
	}
	return s
}

// twoChannels: general holds 1, 3, 9 (5 and 7 were removed); random holds 2, 4, 6, 8, 10.
func twoChannels() *ChatStore {
	s := NewChatStore()
	for i := 1; i <= 10; i++ {
		channel := "random"
		if i%2 == 1 {
			channel = "general"
		}
		s.Post(channel, "ada", fmt.Sprintf("m%d", i))
	}
	s.Remove(7, "ada")
	s.Remove(5, "ada")
	return s
}

// readState: six messages across general and random, for the read-state tests.
func readState() *ChatStore {
	s := NewChatStore()
	s.Post("general", "ada", "morning")                 // 1
	s.Post("general", "grace", "hi @ada")               // 2
	s.Post("random", "linus", "lunch?")                 // 3
	s.Post("general", "linus", "standup in 5")          // 4
	s.Post("general", "ada", "on my way")               // 5
	s.Post("random", "grace", "@ada noodles or pizza?") // 6
	return s
}

func main() {
	// Level 1

	Test("L1 post hands out ids from one global counter", func() {
		s := NewChatStore()
		Equal(s.Post("general", "ada", "hi"), 1)
		Equal(s.Post("random", "grace", "lunch?"), 2)
		Equal(s.Post("general", "linus", "hey"), 3)
	})
	Test("L1 get returns the stored message", func() {
		s := NewChatStore()
		s.Post("general", "ada", "hi")
		s.Post("random", "grace", "lunch?")
		m, ok := s.Get(1)
		EqualMsg("Get(1) found", ok, true)
		Equal(m, Message{ID: 1, Channel: "general", Author: "ada", Text: "hi", Edited: false})
		m, ok = s.Get(2)
		EqualMsg("Get(2) found", ok, true)
		Equal(m, Message{ID: 2, Channel: "random", Author: "grace", Text: "lunch?", Edited: false})
		_, ok = s.Get(3)
		EqualMsg("Get(3) found", ok, false)
	})
	Test("L1 the author can edit a message", func() {
		s := NewChatStore()
		s.Post("general", "ada", "hi")
		EqualMsg("first edit", s.Edit(1, "ada", "hi all"), true)
		m, _ := s.Get(1)
		Equal(m, Message{ID: 1, Channel: "general", Author: "ada", Text: "hi all", Edited: true})
		EqualMsg("second edit", s.Edit(1, "ada", "hi everyone"), true)
		m, _ = s.Get(1)
		Equal(m.Text, "hi everyone")
	})
	Test("L1 only the author can edit or remove", func() {
		s := NewChatStore()
		s.Post("general", "ada", "hi")
		EqualMsg("edit by grace", s.Edit(1, "grace", "hacked"), false)
		EqualMsg("remove by grace", s.Remove(1, "grace"), false)
		m, ok := s.Get(1)
		EqualMsg("Get(1) found", ok, true)
		Equal(m, Message{ID: 1, Channel: "general", Author: "ada", Text: "hi", Edited: false})
	})
	Test("L1 a removed message is gone", func() {
		s := NewChatStore()
		s.Post("general", "ada", "hi")
		s.Post("general", "ada", "typo")
		EqualMsg("first remove", s.Remove(2, "ada"), true)
		_, ok := s.Get(2)
		EqualMsg("get after remove", ok, false)
		EqualMsg("edit after remove", s.Edit(2, "ada", "fixed"), false)
		EqualMsg("second remove", s.Remove(2, "ada"), false)
		m, _ := s.Get(1)
		EqualMsg("the other message", m.Text, "hi")
	})
	Test("L1 unknown ids are rejected", func() {
		s := NewChatStore()
		_, ok := s.Get(1)
		EqualMsg("get on an empty store", ok, false)
		s.Post("general", "ada", "hi")
		_, ok = s.Get(0)
		EqualMsg("Get(0)", ok, false)
		EqualMsg("Edit(42)", s.Edit(42, "ada", "x"), false)
		EqualMsg("Remove(42)", s.Remove(42, "ada"), false)
	})
	Test("L1 ids are not reused after a remove", func() {
		s := NewChatStore()
		s.Post("general", "ada", "one")
		s.Remove(1, "ada")
		Equal(s.Post("general", "ada", "two"), 2)
	})

	// Level 2

	Test("L2 without a cursor: the newest messages, newest first", func() {
		s := seeded(5)
		Equal(ids(s.History("general", 3, Latest())), []int{5, 4, 3})
		Equal(ids(s.History("general", 10, Latest())), []int{5, 4, 3, 2, 1})
		EqualMsg("unknown channel", ids(s.History("nowhere", 10, Latest())), []int{})
	})
	Test("L2 before: the page just older than the cursor", func() {
		s := seeded(10)
		EqualMsg("before 7", ids(s.History("general", 3, Before(7))), []int{6, 5, 4})
		EqualMsg("before 3", ids(s.History("general", 3, Before(3))), []int{2, 1})
		EqualMsg("before 1", ids(s.History("general", 3, Before(1))), []int{})
		EqualMsg("before 1000", ids(s.History("general", 3, Before(1000))), []int{10, 9, 8})
	})
	Test("L2 after: the page just newer than the cursor, still newest first", func() {
		s := seeded(10)
		EqualMsg("after 0", ids(s.History("general", 3, After(0))), []int{3, 2, 1})
		EqualMsg("after 4", ids(s.History("general", 3, After(4))), []int{7, 6, 5})
		EqualMsg("after 8", ids(s.History("general", 5, After(8))), []int{10, 9})
		EqualMsg("after 10", ids(s.History("general", 3, After(10))), []int{})
	})
	Test("L2 limit is clamped to 1..100", func() {
		s := seeded(150)
		EqualMsg("limit 0", ids(s.History("general", 0, Latest())), []int{150})
		EqualMsg("limit -5", ids(s.History("general", -5, Latest())), []int{150})
		EqualMsg("limit 0 after 20", ids(s.History("general", 0, After(20))), []int{21})
		page := s.History("general", 250, Latest())
		EqualMsg("limit 250: page size", len(page), 100)
		EqualMsg("limit 250: first and last id", []int{page[0].ID, page[99].ID}, []int{150, 51})
	})
	Test("L2 channels are separate and removed messages don't count", func() {
		s := twoChannels()
		EqualMsg("general, newest 2", ids(s.History("general", 2, Latest())), []int{9, 3})
		EqualMsg("general, all", ids(s.History("general", 10, Latest())), []int{9, 3, 1})
		EqualMsg("general, after 1", ids(s.History("general", 2, After(1))), []int{9, 3})
		EqualMsg("random, before 8", ids(s.History("random", 10, Before(8))), []int{6, 4, 2})
	})
	Test("L2 a cursor can be a removed id or another channel's id", func() {
		s := twoChannels()
		EqualMsg("general, before removed 7", ids(s.History("general", 2, Before(7))), []int{3, 1})
		EqualMsg("general, after random's 4", ids(s.History("general", 2, After(4))), []int{9})
		EqualMsg("random, after 5", ids(s.History("random", 2, After(5))), []int{8, 6})
	})
	Test("L2 history shows the current text and the edited flag", func() {
		s := NewChatStore()
		s.Post("general", "ada", "hi")
		s.Post("general", "grace", "helo")
		s.Edit(2, "grace", "hello")
		Equal(s.History("general", 10, Latest()), []Message{
			{ID: 2, Channel: "general", Author: "grace", Text: "hello", Edited: true},
			{ID: 1, Channel: "general", Author: "ada", Text: "hi", Edited: false},
		})
	})
	Test("L2 10,000 pages over 100,000 messages", func() {
		s := seeded(100_000)
		for id := 10; id <= 100_000; id += 10 {
			s.Remove(id, "grace")
		}
		state, count, sum := 1, 0, 0
		Within(1000, "10,000 history calls", func() {
			for i := range 10_000 {
				state = state * 48_271 % 2_147_483_647
				id := state%100_000 + 1
				cursor := After(id)
				if i%2 == 0 {
					cursor = Before(id)
				}
				page := s.History("general", 25, cursor)
				count += len(page)
				for _, m := range page {
					sum += m.ID
				}
			}
		})
		EqualMsg("count", count, 249_993)
		EqualMsg("sum", sum, 12_542_454_813)
	})

	// Level 3

	Test("L3 unread counts messages by others", func() {
		s := readState()
		EqualMsg("ada in general", s.UnreadCount("ada", "general"), 2)
		EqualMsg("grace in general", s.UnreadCount("grace", "general"), 3)
		EqualMsg("linus in general", s.UnreadCount("linus", "general"), 3)
		EqualMsg("ada in random", s.UnreadCount("ada", "random"), 2)
		EqualMsg("unknown channel", s.UnreadCount("ada", "nowhere"), 0)
	})
	Test("L3 MarkRead never moves backwards", func() {
		s := readState()
		s.MarkRead("grace", "general", 4)
		EqualMsg("after reading up to 4", s.UnreadCount("grace", "general"), 1)
		s.MarkRead("grace", "general", 2)
		EqualMsg("after marking an older id", s.UnreadCount("grace", "general"), 1)
		s.MarkRead("grace", "general", 5)
		EqualMsg("after reading up to 5", s.UnreadCount("grace", "general"), 0)
		s.Post("general", "linus", "one more")
		EqualMsg("after a new message", s.UnreadCount("grace", "general"), 1)
	})
	Test("L3 read state is per user and per channel", func() {
		s := readState()
		s.MarkRead("ada", "general", 5)
		EqualMsg("ada in general", s.UnreadCount("ada", "general"), 0)
		EqualMsg("ada in random", s.UnreadCount("ada", "random"), 2)
		EqualMsg("linus in general", s.UnreadCount("linus", "general"), 3)
		s.Remove(4, "linus")
		EqualMsg("grace after linus removes 4", s.UnreadCount("grace", "general"), 2)
	})
	Test("L3 mentions match @user as a whole token", func() {
		s := NewChatStore()
		texts := []string{
			"@ada hi",            // 1
			"hey @adam",          // 2
			"@ada_b?",            // 3
			"ping @ada!",         // 4
			"@ada2",              // 5
			"cc @grace and @ada", // 6
			"@adam, then @ada.",  // 7
			"ada without the at", // 8
			"@ADA",               // 9
		}
		for _, text := range texts {
			s.Post("general", "grace", text)
		}
		EqualMsg("ada", s.Mentions("ada", "general"), []int{7, 6, 4, 1})
		EqualMsg("adam", s.Mentions("adam", "general"), []int{7, 2})
		EqualMsg("grace wrote them all", s.Mentions("grace", "general"), []int{})
		EqualMsg("ada in random", s.Mentions("ada", "random"), []int{})
	})
	Test("L3 mentions skip read, removed and own messages", func() {
		s := NewChatStore()
		s.Post("general", "grace", "@ada can you review?") // 1
		s.Post("general", "ada", "@ada note to self")      // 2
		s.Post("general", "linus", "@ada ship it")         // 3
		s.Post("general", "grace", "thanks")               // 4
		s.Post("general", "linus", "@ada one more thing")  // 5
		EqualMsg("at first", s.Mentions("ada", "general"), []int{5, 3, 1})
		s.MarkRead("ada", "general", 1)
		EqualMsg("after reading up to 1", s.Mentions("ada", "general"), []int{5, 3})
		s.Remove(5, "linus")
		EqualMsg("after linus removes 5", s.Mentions("ada", "general"), []int{3})
		s.Edit(4, "grace", "thanks @ada")
		EqualMsg("after grace edits 4", s.Mentions("ada", "general"), []int{4, 3})
		EqualMsg("unread count", s.UnreadCount("ada", "general"), 2)
	})

	RunTests()
}
