mod dojo;
mod solution;

use dojo::*;
use solution::Token::{Ident, LParen, Num, Op, RParen};
use solution::*;

// The tokens borrow from `src`, not from the Lexer, so they can be returned
// after the Lexer is dropped.
fn identifiers<'a>(src: &'a str) -> Vec<&'a str> {
    let lexer = Lexer::new(src);
    lexer
        .filter_map(|token| match token {
            Ok(Ident(name)) => Some(name),
            _ => None,
        })
        .collect()
}

fn main() {
    let mut t = Suite::new();
    t.test("empty input has no tokens", || eq(tokenize(""), Ok(vec![])));
    t.test("whitespace only", || eq(tokenize("  \t\n  "), Ok(vec![])));
    t.test("a single number", || eq(tokenize("42"), Ok(vec![Num(42)])));
    t.test("readme example", || {
        eq(
            tokenize("x1 + 42*(y - 3)"),
            Ok(vec![Ident("x1"), Op('+'), Num(42), Op('*'), LParen, Ident("y"), Op('-'), Num(3), RParen]),
        )
    });
    t.test("identifiers can contain underscores and digits", || {
        eq(tokenize("_tmp foo_bar9"), Ok(vec![Ident("_tmp"), Ident("foo_bar9")]))
    });
    t.test("every operator", || {
        eq(tokenize("+-*/%"), Ok(vec![Op('+'), Op('-'), Op('*'), Op('/'), Op('%')]))
    });
    t.test("tokens need no spaces between them", || {
        eq(
            tokenize("a+b*(c)"),
            Ok(vec![Ident("a"), Op('+'), Ident("b"), Op('*'), LParen, Ident("c"), RParen]),
        )
    });
    t.test("unexpected character reports its position", || {
        eq(tokenize("1 + $"), Err(LexError::Unexpected { ch: '$', pos: 4 }))
    });
    t.test("positions are byte offsets", || {
        eq(tokenize("ab é"), Err(LexError::Unexpected { ch: 'é', pos: 3 }));
        // "na" is an identifier; 'ï' is not an ASCII letter.
        eq(tokenize("count * 2 + naïve"), Err(LexError::Unexpected { ch: 'ï', pos: 14 }));
    });
    t.test("numbers too large for i64", || {
        eq(tokenize("9223372036854775807"), Ok(vec![Num(i64::MAX)]));
        eq(tokenize("99999999999999999999"), Err(LexError::NumberTooLarge { pos: 0 }));
        eq(tokenize("1 + 99999999999999999999"), Err(LexError::NumberTooLarge { pos: 4 }));
    });
    t.test("the iterator is finished after an error", || {
        let mut lexer = Lexer::new("1 $ 2");
        eq_msg("first", lexer.next(), Some(Ok(Num(1))));
        eq_msg("second", lexer.next(), Some(Err(LexError::Unexpected { ch: '$', pos: 2 })));
        eq_msg("third", lexer.next(), None);
        eq_msg("fourth", lexer.next(), None);
    });
    t.test("identifiers borrow from the input", || {
        let src = String::from("alpha + beta");
        match tokenize(&src) {
            Ok(tokens) => match tokens.get(2) {
                Some(&Ident(name)) => {
                    eq(name, "beta");
                    check(
                        std::ptr::eq(name, &src[8..12]),
                        "Ident(\"beta\") should point into the source string, not at a copy",
                    );
                }
                other => fail(format!("expected the third token to be Ident(\"beta\"), got {other:?}")),
            },
            Err(e) => fail(format!("expected tokens, got {e:?}")),
        }
    });
    t.test("the lexer is lazy", || {
        let first_two: Vec<_> = Lexer::new("1 2 3 $").take(2).collect();
        eq(first_two, vec![Ok(Num(1)), Ok(Num(2))]);
    });
    t.test("tokens can outlive the lexer", || {
        let src = String::from("x + y1 * (z_ - 2)");
        eq(identifiers(&src), vec!["x", "y1", "z_"]);
    });
    t.run();
}
