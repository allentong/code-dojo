package main

// Message is one chat message.
type Message struct {
	ID      int
	Channel string
	Author  string
	Text    string
	Edited  bool
}

type cursorKind int

const (
	cursorLatest cursorKind = iota
	cursorBefore
	cursorAfter
)

// Cursor picks which page History returns. Build one with Latest, Before or After.
type Cursor struct {
	kind cursorKind
	id   int
}

// Latest selects the newest messages.
func Latest() Cursor { return Cursor{kind: cursorLatest} }

// Before selects the newest messages with an id below id.
func Before(id int) Cursor { return Cursor{kind: cursorBefore, id: id} }

// After selects the oldest messages with an id above id.
func After(id int) Cursor { return Cursor{kind: cursorAfter, id: id} }

// ChatStore keeps the messages of every channel.
type ChatStore struct {
	// your fields
}

// NewChatStore returns an empty store. Ids start at 1.
func NewChatStore() *ChatStore {
	panic("TODO: implement NewChatStore")
}

// Level 1

// Post stores a new message and returns its id.
func (s *ChatStore) Post(channel, author, text string) int {
	panic("TODO: implement Post")
}

// Edit replaces the text and marks the message edited. It returns false if
// the message is missing, removed or not written by author.
func (s *ChatStore) Edit(id int, author, text string) bool {
	panic("TODO: implement Edit")
}

// Remove deletes the message. Same rules as Edit.
func (s *ChatStore) Remove(id int, author string) bool {
	panic("TODO: implement Remove")
}

// Get returns the message and true, or false if it is missing or removed.
func (s *ChatStore) Get(id int) (Message, bool) {
	panic("TODO: implement Get")
}

// Level 2

// History returns one page of the channel's live messages, newest first.
// limit is clamped to 1..100.
func (s *ChatStore) History(channel string, limit int, cursor Cursor) []Message {
	panic("TODO: implement History")
}

// Level 3

// MarkRead records that user has read channel up to id. It never moves backwards.
func (s *ChatStore) MarkRead(user, channel string, id int) {
	panic("TODO: implement MarkRead")
}

// UnreadCount counts live messages above the user's last read id that the
// user didn't write.
func (s *ChatStore) UnreadCount(user, channel string) int {
	panic("TODO: implement UnreadCount")
}

// Mentions returns the ids of the user's unread messages that mention
// "@user", newest first.
func (s *ChatStore) Mentions(user, channel string) []int {
	panic("TODO: implement Mentions")
}
