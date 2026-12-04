use std::cmp::Reverse;
use std::collections::{BTreeMap, HashMap};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Sample {
    pub ts: i64,
    pub stack: Vec<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Kind {
    Start,
    End,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Event {
    pub kind: Kind,
    pub ts: i64,
    pub name: String,
}

pub fn to_events(samples: &[Sample]) -> Vec<Event> {
    let mut events = Vec::new();
    let mut open: &[String] = &[];
    for sample in samples {
        switch_stack(&mut events, open, &sample.stack, sample.ts);
        open = &sample.stack;
    }
    if let Some(last) = samples.last() {
        switch_stack(&mut events, open, &[], last.ts);
    }
    events
}

/// Appends the events that turn the `from` stack into the `to` stack.
fn switch_stack(events: &mut Vec<Event>, from: &[String], to: &[String], ts: i64) {
    let common = from.iter().zip(to).take_while(|(a, b)| a == b).count();
    for name in from[common..].iter().rev() {
        events.push(Event { kind: Kind::End, ts, name: name.clone() });
    }
    for name in &to[common..] {
        events.push(Event { kind: Kind::Start, ts, name: name.clone() });
    }
}

pub fn folded(samples: &[Sample]) -> Vec<String> {
    // A BTreeMap keeps its keys in byte order, which is the order we want.
    let mut counts: BTreeMap<String, usize> = BTreeMap::new();
    for sample in samples.iter().filter(|s| !s.stack.is_empty()) {
        *counts.entry(sample.stack.join(";")).or_insert(0) += 1;
    }
    counts.into_iter().map(|(stack, n)| format!("{stack} {n}")).collect()
}

pub fn hottest(samples: &[Sample], k: usize) -> Vec<String> {
    let mut self_time: HashMap<&str, i64> = HashMap::new();
    for pair in samples.windows(2) {
        if let Some(leaf) = pair[0].stack.last() {
            *self_time.entry(leaf.as_str()).or_insert(0) += pair[1].ts - pair[0].ts;
        }
    }
    let mut ranked: Vec<(&str, i64)> = self_time.into_iter().collect();
    ranked.sort_by_key(|&(name, total)| (Reverse(total), name));
    ranked.into_iter().take(k).map(|(name, total)| format!("{name} {total}")).collect()
}
