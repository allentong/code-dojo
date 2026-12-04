// Test helpers for Rust exercises. The server copies this file next to your
// solution.rs and the exercise's tests (main.rs).
#![allow(dead_code)]

use std::cell::RefCell;
use std::fmt::Debug;
use std::io::Write;
use std::panic::{self, AssertUnwindSafe};
use std::time::Instant;

struct Failure(String);

thread_local! {
    static LAST_PANIC: RefCell<Option<String>> = const { RefCell::new(None) };
}

pub struct Suite {
    tests: Vec<(String, Box<dyn FnOnce()>)>,
}

impl Suite {
    pub fn new() -> Self {
        Suite { tests: Vec::new() }
    }

    pub fn test(&mut self, name: &str, body: impl FnOnce() + 'static) {
        self.tests.push((name.to_string(), Box::new(body)));
    }

    pub fn run(self) {
        panic::set_hook(Box::new(|info| {
            if info.payload().downcast_ref::<Failure>().is_some() {
                return;
            }
            let msg = payload_text(info.payload());
            let text = match info.location() {
                Some(loc) => format!("panicked at {}:{}: {}", loc.file(), loc.line(), msg),
                None => format!("panicked: {}", msg),
            };
            LAST_PANIC.with(|p| *p.borrow_mut() = Some(text));
        }));
        emit(&["PLAN", &self.tests.len().to_string()]);
        for (name, body) in self.tests {
            emit(&["START", &name]);
            LAST_PANIC.with(|p| *p.borrow_mut() = None);
            match panic::catch_unwind(AssertUnwindSafe(body)) {
                Ok(()) => emit(&["PASS", &name]),
                Err(payload) => {
                    let message = match payload.downcast_ref::<Failure>() {
                        Some(Failure(m)) => m.clone(),
                        None => LAST_PANIC
                            .with(|p| p.borrow_mut().take())
                            .unwrap_or_else(|| format!("panicked: {}", payload_text(&*payload))),
                    };
                    emit(&["FAIL", &name, &message]);
                }
            }
        }
        emit(&["DONE"]);
    }
}

pub fn eq<T: PartialEq + Debug>(actual: T, expected: T) {
    if actual != expected {
        fail(format!("expected {:?}, got {:?}", expected, actual));
    }
}

pub fn eq_msg<T: PartialEq + Debug>(label: &str, actual: T, expected: T) {
    if actual != expected {
        fail(format!("{}: expected {:?}, got {:?}", label, expected, actual));
    }
}

pub fn check(condition: bool, message: &str) {
    if !condition {
        fail(message.to_string());
    }
}

/// Runs `body` and fails unless it finishes within `ms` milliseconds.
pub fn within<T>(ms: u128, what: &str, body: impl FnOnce() -> T) -> T {
    let start = Instant::now();
    let out = body();
    let took = start.elapsed().as_millis();
    if took > ms {
        fail(format!("{} took {} ms; the limit is {} ms", what, took, ms));
    }
    out
}

pub fn fail(message: String) -> ! {
    panic::panic_any(Failure(message))
}

fn payload_text(payload: &(dyn std::any::Any + Send)) -> String {
    if let Some(s) = payload.downcast_ref::<&str>() {
        s.to_string()
    } else if let Some(s) = payload.downcast_ref::<String>() {
        s.clone()
    } else {
        "unknown panic".to_string()
    }
}

fn escape(s: &str) -> String {
    s.replace('\\', "\\\\").replace('\t', "\\t").replace('\r', "\\r").replace('\n', "\\n")
}

fn emit(parts: &[&str]) {
    let mut line = String::from("@@DOJO");
    for p in parts {
        line.push('\t');
        line.push_str(&escape(p));
    }
    let mut out = std::io::stdout().lock();
    let _ = writeln!(out, "{}", line);
    let _ = out.flush();
}
