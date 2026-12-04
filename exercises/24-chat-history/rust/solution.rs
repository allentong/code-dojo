use std::collections::{BTreeSet, HashMap};
use std::ops::Bound::{Excluded, Unbounded};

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
    next_id: u64,
    messages: HashMap<u64, Message>,
    /// Live ids per channel. A BTreeSet keeps them sorted and removes in O(log n).
    channels: HashMap<String, BTreeSet<u64>>,
    /// (user, channel) -> highest id marked read.
    last_read: HashMap<(String, String), u64>,
}

impl ChatStore {
    pub fn new() -> Self {
        ChatStore {
            next_id: 1,
            messages: HashMap::new(),
            channels: HashMap::new(),
            last_read: HashMap::new(),
        }
    }

    // Level 1

    pub fn post(&mut self, channel: &str, author: &str, text: &str) -> u64 {
        let id = self.next_id;
        self.next_id += 1;
        let message = Message {
            id,
            channel: channel.to_string(),
            author: author.to_string(),
            text: text.to_string(),
            edited: false,
        };
        self.messages.insert(id, message);
        self.channels.entry(channel.to_string()).or_default().insert(id);
        id
    }

    pub fn edit(&mut self, id: u64, author: &str, text: &str) -> bool {
        match self.messages.get_mut(&id) {
            Some(message) if message.author == author => {
                message.text = text.to_string();
                message.edited = true;
                true
            }
            _ => false,
        }
    }

    pub fn remove(&mut self, id: u64, author: &str) -> bool {
        if !self.messages.get(&id).is_some_and(|m| m.author == author) {
            return false;
        }
        let message = self.messages.remove(&id).expect("checked above");
        if let Some(ids) = self.channels.get_mut(&message.channel) {
            ids.remove(&id);
        }
        true
    }

    pub fn get(&self, id: u64) -> Option<&Message> {
        self.messages.get(&id)
    }

    // Level 2

    pub fn history(&self, channel: &str, limit: i32, cursor: Cursor) -> Vec<&Message> {
        let Some(ids) = self.channels.get(channel) else {
            return Vec::new();
        };
        let size = limit.clamp(1, 100) as usize;
        let page: Vec<u64> = match cursor {
            Cursor::Latest => ids.iter().rev().take(size).copied().collect(),
            Cursor::Before(before) => ids.range(..before).rev().take(size).copied().collect(),
            Cursor::After(after) => {
                let mut oldest: Vec<u64> = ids.range((Excluded(after), Unbounded)).take(size).copied().collect();
                oldest.reverse();
                oldest
            }
        };
        page.iter().map(|id| &self.messages[id]).collect()
    }

    // Level 3

    pub fn mark_read(&mut self, user: &str, channel: &str, id: u64) {
        let last = self.last_read.entry((user.to_string(), channel.to_string())).or_insert(0);
        *last = (*last).max(id);
    }

    pub fn unread_count(&self, user: &str, channel: &str) -> usize {
        self.unread(user, channel).count()
    }

    pub fn mentions(&self, user: &str, channel: &str) -> Vec<u64> {
        self.unread(user, channel)
            .filter(|m| mentions_user(&m.text, user))
            .map(|m| m.id)
            .collect()
    }

    /// Unread messages by others, newest first.
    fn unread<'a>(&'a self, user: &'a str, channel: &str) -> impl Iterator<Item = &'a Message> + 'a {
        let last = self
            .last_read
            .get(&(user.to_string(), channel.to_string()))
            .copied()
            .unwrap_or(0);
        self.channels
            .get(channel)
            .into_iter()
            .flat_map(move |ids| ids.range((Excluded(last), Unbounded)).rev())
            .map(|id| &self.messages[id])
            .filter(move |m| m.author != user)
    }
}

/// True if `text` has "@user" followed by the end or a character that can't continue a name.
fn mentions_user(text: &str, user: &str) -> bool {
    let tag = format!("@{user}");
    text.match_indices(&tag).any(|(at, _)| {
        match text[at + tag.len()..].chars().next() {
            None => true,
            Some(c) => !(c.is_ascii_alphanumeric() || c == '_'),
        }
    })
}
