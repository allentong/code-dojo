# Config parser with real errors

Parse a small `key = value` format into a map. If the input is broken, report the first problem and its line number.

Lines are separated by `\n` and numbered from 1. For each line:

1. Trim surrounding whitespace. This also removes a trailing `\r`.
2. Skip blank lines and lines that start with `#`.
3. Split at the **first** `=`. Trim the key and the value. The value may be empty and may contain more `=` signs.
4. Stop at the first error:
   - the line has no `=`: **missing equals**
   - the key is empty: **empty key**
   - the key already appeared on an earlier line: **duplicate key** (report which key)

Each language models the error its own way: an enum in Rust, a typed error in Go, a sum type in Haskell, a checked exception in Java, a `ValueError` subclass in Python, a discriminated union in TypeScript. The starter shows the shape the tests expect. Error messages look like this:

```
line 3: missing '='
line 2: empty key
line 5: duplicate key 'port'
```

Example input:

```
# server
host = example.com
port=8080

url = http://x.test/?a=b
```

Result: `host` is `example.com`, `port` is `8080`, `url` is `http://x.test/?a=b`.
