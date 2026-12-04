# Zero-copy tokenizer (Rust)

Write an iterator that splits arithmetic source into tokens without copying. Identifiers borrow their text from the input, so tokens carry the input's lifetime.

```rust
let tokens = tokenize("x1 + 42*(y - 3)")?;
// [Ident("x1"), Op('+'), Num(42), Op('*'), LParen, Ident("y"), Op('-'), Num(3), RParen]
```

Token rules:

- Whitespace separates tokens and is skipped.
- `Num(i64)`: one or more ASCII digits. A number that doesn't fit in `i64` is `LexError::NumberTooLarge { pos }`.
- `Ident(&str)`: a letter or `_`, then any letters, digits or `_`.
- `Op(char)`: one of `+ - * / %`.
- `LParen` and `RParen`.
- Anything else is `LexError::Unexpected { ch, pos }`.
- `pos` is the **byte** offset where the token starts.
- After yielding an error the iterator is finished and returns `None`.

The types and the `Lexer` struct are in the starter. You write `Iterator::next` and `tokenize`. `next` is where the lifetimes have to line up. `tokenize` collects the iterator into a `Result`.
