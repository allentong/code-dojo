use std::collections::BTreeMap;
use std::fmt;

/// The first problem in the input. Lines are numbered from 1.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ConfigError {
    /// The line has no '='.
    MissingEquals { line: usize },
    /// The text before the first '=' is blank.
    EmptyKey { line: usize },
    /// The key already appeared on an earlier line.
    DuplicateKey { line: usize, key: String },
}

impl fmt::Display for ConfigError {
    /// Formats the error as "line 3: missing '='", "line 2: empty key" or
    /// "line 5: duplicate key 'port'".
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        todo!("implement Display for ConfigError")
    }
}

impl std::error::Error for ConfigError {}

/// Parses `key = value` lines into a map, or returns the first error.
pub fn parse_config(text: &str) -> Result<BTreeMap<String, String>, ConfigError> {
    todo!("implement parse_config")
}
