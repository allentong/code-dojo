use std::collections::{BTreeSet, HashMap, HashSet};
use std::fmt;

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

pub fn build_order(tasks: &[&str], deps: &[(&str, &str)]) -> Result<Vec<String>, CycleError> {
    // Count each distinct dependency once.
    let edges: HashSet<(&str, &str)> = deps.iter().copied().collect();

    let mut unmet: HashMap<&str, usize> = tasks.iter().map(|&task| (task, 0)).collect();
    let mut dependents: HashMap<&str, Vec<&str>> = HashMap::new();
    for (before, after) in edges {
        *unmet.entry(after).or_default() += 1;
        dependents.entry(before).or_default().push(after);
    }

    let mut ready: BTreeSet<&str> = unmet
        .iter()
        .filter(|&(_, &count)| count == 0)
        .map(|(&task, _)| task)
        .collect();
    let mut order = Vec::with_capacity(unmet.len());
    while let Some(task) = ready.pop_first() {
        order.push(task.to_string());
        for &next in dependents.get(task).into_iter().flatten() {
            if let Some(count) = unmet.get_mut(next) {
                *count -= 1;
                if *count == 0 {
                    ready.insert(next);
                }
            }
        }
    }

    if order.len() == unmet.len() {
        return Ok(order);
    }
    // Scheduled tasks are at zero. Everything else still waits on something.
    let mut blocked: Vec<String> = unmet
        .into_iter()
        .filter(|&(_, count)| count > 0)
        .map(|(task, _)| task.to_string())
        .collect();
    blocked.sort_unstable();
    Err(CycleError { blocked })
}
