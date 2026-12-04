use std::fmt::Write;

pub fn encode(s: &str) -> String {
    let mut out = String::new();
    let mut chars = s.chars().peekable();
    while let Some(c) = chars.next() {
        let mut count = 1;
        while chars.next_if_eq(&c).is_some() {
            count += 1;
        }
        // Writing to a String never fails.
        write!(out, "{count}{c}").unwrap();
    }
    out
}

pub fn decode(s: &str) -> String {
    let mut out = String::new();
    let mut count = 0;
    for c in s.chars() {
        match c.to_digit(10) {
            Some(digit) => count = count * 10 + digit as usize,
            None => {
                out.extend(std::iter::repeat_n(c, count));
                count = 0;
            }
        }
    }
    out
}
