/// One profiler sample: the call stack at time `ts`, outermost frame first.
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

/// A function frame starting or ending at time `ts`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Event {
    pub kind: Kind,
    pub ts: i64,
    pub name: String,
}

/// Level 1: start and end events from consecutive stacks.
pub fn to_events(samples: &[Sample]) -> Vec<Event> {
    todo!("implement to_events")
}

/// Level 2: "main;a;b 3" lines, one per distinct non-empty stack, sorted by stack text.
pub fn folded(samples: &[Sample]) -> Vec<String> {
    todo!("implement folded")
}

/// Level 3: "name total" lines by self time, largest first, ties by name, at most `k`.
pub fn hottest(samples: &[Sample], k: usize) -> Vec<String> {
    todo!("implement hottest")
}
