# Parser combinators from scratch (Haskell)

Build a small parser library, then use it to evaluate integer arithmetic.

```haskell
newtype Parser a = Parser { runParser :: String -> Maybe (a, String) }
```

1. Write the `Functor`, `Applicative`, `Monad` and `Alternative` instances. `many` and `some` then come for free from `Alternative`.
2. Write the primitives: `satisfy`, `char`, `spaces`, `token`, `symbol`, `number` and `chainl1`. The starter documents each one.
3. Write `expr` with this grammar. Every token may be followed by spaces.

   ```
   expr   = term   (('+' | '-') term)*      left-associative
   term   = factor (('*' | '/') factor)*    left-associative
   factor = number | '(' expr ')'
   ```

4. `evaluate` skips leading spaces, parses an `expr`, and requires the parse to consume the whole input. It returns `Nothing` on a syntax error or a division by zero.

Division is `div`, which rounds toward negative infinity: `(1 - 8) / 2` is `-4`. Numbers are non-negative literals. There is no unary minus.
