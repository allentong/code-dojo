/// One token. `Ident` borrows its text from the source string.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Token<'a> {
    Num(i64),
    Ident(&'a str),
    Op(char),
    LParen,
    RParen,
}

/// What went wrong. `pos` is the byte offset where the bad token starts.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum LexError {
    Unexpected { ch: char, pos: usize },
    NumberTooLarge { pos: usize },
}

/// Yields the tokens of `src` one at a time. After an error it is finished.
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

impl<'a> Iterator for Lexer<'a> {
    type Item = Result<Token<'a>, LexError>;

    /// Returns the next token, an error, or `None` at the end of the input
    /// and after an error.
    fn next(&mut self) -> Option<Self::Item> {
        todo!("implement Lexer::next")
    }
}

/// Lexes all of `src`, stopping at the first error.
pub fn tokenize(src: &str) -> Result<Vec<Token<'_>>, LexError> {
    todo!("implement tokenize")
}
