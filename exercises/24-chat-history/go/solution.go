package main

import (
	"slices"
	"sort"
	"strings"
)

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

type readKey struct{ user, channel string }

// ChatStore keeps the messages of every channel.
type ChatStore struct {
	nextID   int
	messages map[int]Message // live messages only
	// Every id posted to each channel, ascending. Removed ids stay; readers skip them.
	channels map[string][]int
	lastRead map[readKey]int
}

func NewChatStore() *ChatStore {
	return &ChatStore{
		nextID:   1,
		messages: map[int]Message{},
		channels: map[string][]int{},
		lastRead: map[readKey]int{},
	}
}

// Level 1

func (s *ChatStore) Post(channel, author, text string) int {
	id := s.nextID
	s.nextID++
	s.messages[id] = Message{ID: id, Channel: channel, Author: author, Text: text}
	s.channels[channel] = append(s.channels[channel], id)
	return id
}

func (s *ChatStore) Edit(id int, author, text string) bool {
	m, ok := s.messages[id]
	if !ok || m.Author != author {
		return false
	}
	m.Text = text
	m.Edited = true
	s.messages[id] = m
	return true
}

func (s *ChatStore) Remove(id int, author string) bool {
	m, ok := s.messages[id]
	if !ok || m.Author != author {
		return false
	}
	delete(s.messages, id)
	return true
}

func (s *ChatStore) Get(id int) (Message, bool) {
	m, ok := s.messages[id]
	return m, ok
}

// Level 2

func (s *ChatStore) History(channel string, limit int, cursor Cursor) []Message {
	ids := s.channels[channel]
	size := min(max(limit, 1), 100)
	page := []Message{}
	if cursor.kind == cursorAfter {
		// Collect the oldest ids above the cursor, then flip to newest first.
		for i := sort.SearchInts(ids, cursor.id+1); i < len(ids) && len(page) < size; i++ {
			if m, ok := s.messages[ids[i]]; ok {
				page = append(page, m)
			}
		}
		slices.Reverse(page)
		return page
	}
	end := len(ids)
	if cursor.kind == cursorBefore {
		end = sort.SearchInts(ids, cursor.id)
	}
	for i := end - 1; i >= 0 && len(page) < size; i-- {
		if m, ok := s.messages[ids[i]]; ok {
			page = append(page, m)
		}
	}
	return page
}

// Level 3

func (s *ChatStore) MarkRead(user, channel string, id int) {
	key := readKey{user, channel}
	s.lastRead[key] = max(s.lastRead[key], id)
}

func (s *ChatStore) UnreadCount(user, channel string) int {
	return len(s.unread(user, channel))
}

func (s *ChatStore) Mentions(user, channel string) []int {
	ids := []int{}
	for _, m := range s.unread(user, channel) {
		if mentionsUser(m.Text, user) {
			ids = append(ids, m.ID)
		}
	}
	return ids
}

// unread returns the live messages by others above the user's last read id, newest first.
func (s *ChatStore) unread(user, channel string) []Message {
	ids := s.channels[channel]
	last := s.lastRead[readKey{user, channel}]
	var unread []Message
	for i := len(ids) - 1; i >= 0 && ids[i] > last; i-- {
		if m, ok := s.messages[ids[i]]; ok && m.Author != user {
			unread = append(unread, m)
		}
	}
	return unread
}

// mentionsUser reports whether text has "@user" followed by the end or a
// character that can't continue a name.
func mentionsUser(text, user string) bool {
	tag := "@" + user
	for from := 0; ; {
		at := strings.Index(text[from:], tag)
		if at < 0 {
			return false
		}
		end := from + at + len(tag)
		if end == len(text) || !isNameChar(text[end]) {
			return true
		}
		from += at + 1
	}
}

func isNameChar(c byte) bool {
	return c == '_' || '0' <= c && c <= '9' || 'a' <= c && c <= 'z' || 'A' <= c && c <= 'Z'
}
