use std::iter::FusedIterator;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Token<'a> {
    Num(i64),
    Ident(&'a str),
    Op(char),
    LParen,
    RParen,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum LexError {
    Unexpected { ch: char, pos: usize },
    NumberTooLarge { pos: usize },
}

pub struct Lexer<'a> {
    src: &'a str,
    pos: usize,
    done: bool,
}

impl<'a> Lexer<'a> {
    pub fn new(src: &'a str) -> Self {
        Lexer { src, pos: 0, done: false }
    }
}

/// Byte offset of the first char at or after `from` that fails `pred`, or
/// `s.len()` if they all pass.
fn scan_while(s: &str, from: usize, pred: impl Fn(char) -> bool) -> usize {
    s[from..].find(|c: char| !pred(c)).map_or(s.len(), |n| from + n)
}

impl<'a> Iterator for Lexer<'a> {
    type Item = Result<Token<'a>, LexError>;

    fn next(&mut self) -> Option<Self::Item> {
        if self.done {
            return None;
        }
        // Copy the &'a str out of self so slices of it live for 'a, not for
        // this borrow of self.
        let src = self.src;
        let start = scan_while(src, self.pos, char::is_whitespace);
        let Some(ch) = src[start..].chars().next() else {
            self.done = true;
            return None;
        };

        let (result, end) = match ch {
            '0'..='9' => {
                let end = scan_while(src, start, |c| c.is_ascii_digit());
                // Only digits, so parse can only fail by overflowing.
                let result = src[start..end]
                    .parse()
                    .map(Token::Num)
                    .map_err(|_| LexError::NumberTooLarge { pos: start });
                (result, end)
            }
            c if c.is_ascii_alphabetic() || c == '_' => {
                let end = scan_while(src, start, |c| c.is_ascii_alphanumeric() || c == '_');
                (Ok(Token::Ident(&src[start..end])), end)
            }
            '+' | '-' | '*' | '/' | '%' => (Ok(Token::Op(ch)), start + 1),
            '(' => (Ok(Token::LParen), start + 1),
            ')' => (Ok(Token::RParen), start + 1),
            _ => (Err(LexError::Unexpected { ch, pos: start }), start + ch.len_utf8()),
        };
        self.pos = end;
        self.done = result.is_err();
        Some(result)
    }
}

// Once `next` returns None it keeps returning None.
impl FusedIterator for Lexer<'_> {}

pub fn tokenize(src: &str) -> Result<Vec<Token<'_>>, LexError> {
    Lexer::new(src).collect()
}
