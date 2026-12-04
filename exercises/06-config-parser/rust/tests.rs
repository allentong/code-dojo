mod dojo;
mod solution;

use dojo::*;
use solution::*;
use std::collections::BTreeMap;

fn config(pairs: &[(&str, &str)]) -> Result<BTreeMap<String, String>, ConfigError> {
    Ok(pairs.iter().map(|&(k, v)| (k.to_string(), v.to_string())).collect())
}

// `?` converts a ConfigError into Box<dyn Error> because ConfigError implements Error.
fn count_keys(text: &str) -> Result<usize, Box<dyn std::error::Error>> {
    Ok(parse_config(text)?.len())
}

fn main() {
    let mut t = Suite::new();
    t.test("empty input gives an empty map", || eq(parse_config(""), config(&[])));
    t.test("simple pairs", || eq(parse_config("a=1\nb=2"), config(&[("a", "1"), ("b", "2")])));
    t.test("keys and values are trimmed", || {
        eq(parse_config("  host =  example.com  "), config(&[("host", "example.com")]))
    });
    t.test("comments and blank lines are skipped", || {
        eq(parse_config("# c\n\n   # indented\nx = 1\n"), config(&[("x", "1")]))
    });
    t.test("value keeps later '=' signs", || {
        eq(parse_config("url = http://x.test/?a=b"), config(&[("url", "http://x.test/?a=b")]))
    });
    t.test("empty value is allowed", || eq(parse_config("empty ="), config(&[("empty", "")])));
    t.test("CRLF line endings", || {
        eq(parse_config("a=1\r\nb=2\r\n"), config(&[("a", "1"), ("b", "2")]))
    });
    t.test("missing '=' reports its line", || {
        eq(parse_config("a=1\n\njust text"), Err(ConfigError::MissingEquals { line: 3 }))
    });
    t.test("empty key reports its line", || {
        eq(parse_config("a=1\n = 2"), Err(ConfigError::EmptyKey { line: 2 }))
    });
    t.test("duplicate key reports the key and its line", || {
        eq(
            parse_config("port=1\nhost=x\nport=2"),
            Err(ConfigError::DuplicateKey { line: 3, key: "port".to_string() }),
        )
    });
    t.test("first error wins", || {
        eq(parse_config("oops\n=1\na=1\na=2"), Err(ConfigError::MissingEquals { line: 1 }))
    });
    t.test("error messages", || {
        eq(ConfigError::MissingEquals { line: 3 }.to_string(), "line 3: missing '='".to_string());
        eq(ConfigError::EmptyKey { line: 2 }.to_string(), "line 2: empty key".to_string());
        eq(
            ConfigError::DuplicateKey { line: 5, key: "port".to_string() }.to_string(),
            "line 5: duplicate key 'port'".to_string(),
        );
    });
    t.test("? converts the error into Box<dyn Error>", || {
        match count_keys("a = 1\nb = 2") {
            Ok(n) => eq(n, 2),
            Err(e) => fail(format!("expected Ok(2), got Err({e})")),
        }
        match count_keys("a=1\na=2") {
            Ok(n) => fail(format!("expected an error, got Ok({n})")),
            Err(e) => {
                eq(e.to_string(), "line 2: duplicate key 'a'".to_string());
                eq(
                    e.downcast_ref::<ConfigError>(),
                    Some(&ConfigError::DuplicateKey { line: 2, key: "a".to_string() }),
                );
            }
        }
    });
    t.run();
}
