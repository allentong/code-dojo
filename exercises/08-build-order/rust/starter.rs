use std::fmt;

/// Every task that could not be scheduled because of a cycle, sorted.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CycleError {
    pub blocked: Vec<String>,
}

impl fmt::Display for CycleError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "cycle among: {}", self.blocked.join(", "))
    }
}

impl std::error::Error for CycleError {}

/// Orders `tasks` so that for every dependency `(a, b)`, `a` comes before `b`.
/// Whenever several tasks are ready, the alphabetically smallest runs first.
pub fn build_order(tasks: &[&str], deps: &[(&str, &str)]) -> Result<Vec<String>, CycleError> {
    todo!("implement build_order")
}
