#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Message {
    pub id: u64,
    pub channel: String,
    pub author: String,
    pub text: String,
    pub edited: bool,
}

/// Which page `history` returns.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Cursor {
    /// The newest messages.
    Latest,
    /// The newest messages with an id below this one.
    Before(u64),
    /// The oldest messages with an id above this one.
    After(u64),
}

pub struct ChatStore {
    // TODO: add your fields
}

impl ChatStore {
    /// Creates an empty store. Ids start at 1.
    pub fn new() -> Self {
        todo!("implement new")
    }

    // Level 1

    /// Stores a new message and returns its id.
    pub fn post(&mut self, channel: &str, author: &str, text: &str) -> u64 {
        todo!("implement post")
    }

    /// Replaces the text and marks the message edited. False if the message
    /// is missing, removed or not written by `author`.
    pub fn edit(&mut self, id: u64, author: &str, text: &str) -> bool {
        todo!("implement edit")
    }

    /// Deletes the message. Same rules as `edit`.
    pub fn remove(&mut self, id: u64, author: &str) -> bool {
        todo!("implement remove")
    }

    /// The message, or None if it is missing or removed.
    pub fn get(&self, id: u64) -> Option<&Message> {
        todo!("implement get")
    }

    // Level 2

    /// One page of the channel's live messages, newest first. `limit` is
    /// clamped to 1..=100.
    pub fn history(&self, channel: &str, limit: i32, cursor: Cursor) -> Vec<&Message> {
        todo!("implement history")
    }

    // Level 3

    /// Records that `user` has read `channel` up to `id`. Never moves backwards.
    pub fn mark_read(&mut self, user: &str, channel: &str, id: u64) {
        todo!("implement mark_read")
    }

    /// Live messages above the user's last read id, not written by the user.
    pub fn unread_count(&self, user: &str, channel: &str) -> usize {
        todo!("implement unread_count")
    }

    /// Ids of the user's unread messages that mention `@user`, newest first.
    pub fn mentions(&self, user: &str, channel: &str) -> Vec<u64> {
        todo!("implement mentions")
    }
}
