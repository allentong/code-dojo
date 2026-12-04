# Lazy log pipeline (Python)

A service writes more log lines than fit in memory, and some sources never end. Use generators to build the stages of a pipeline that handles one record at a time.

```python
records = parse_records(open("app.log"))   # nothing has been read yet
errors = (r for r in records if r.level == "ERROR")
for batch in chunked(errors, 100):
    send(batch)                            # reads only as far as this batch needs
```

`Record` is in the starter:

```python
@dataclass(frozen=True)
class Record:
    ts: int
    level: str
    message: str
```

## The stages

1. `parse_records(lines)` turns lines like `"1712 ERROR disk full"` into `Record(1712, "ERROR", "disk full")`.
   - Strip each line. Skip blank lines and lines that start with `#`.
   - Split on whitespace into at most three parts: an integer timestamp, a level and the message. The message is the rest of the line. It keeps its inner spaces and may be empty.
   - A line with no level, or whose timestamp is not an integer, raises `ValueError("line N: malformed record")`. N counts every input line from 1, including skipped ones. Raise it when the consumer reaches that line, not before.
2. `sliding_windows(items, size)` yields every run of `size` neighbouring items as a tuple. `[1, 2, 3, 4]` with size 2 gives `(1, 2)`, `(2, 3)`, `(3, 4)`. Fewer than `size` items give nothing.
3. `chunked(items, n)` yields lists of `n` items, then a shorter list for any leftovers. It never yields an empty list.
4. `merge_sorted(*streams, key=None)` merges streams that are each sorted by `key` into one sorted stream. When `key` is None, compare the items themselves. On equal keys, the item from the earlier stream comes first.
5. `timed(label, sink, clock=time.perf_counter)` is a context manager. When the block ends, it appends `(label, seconds)` to the list `sink`, where `seconds` is the `clock()` reading at exit minus the reading at entry. It records the time even when the block raises, and lets the exception through.

| Call | Yields |
|---|---|
| `sliding_windows("abcd", 3)` | `("a", "b", "c")`, `("b", "c", "d")` |
| `chunked(range(7), 3)` | `[0, 1, 2]`, `[3, 4, 5]`, `[6]` |
| `merge_sorted([1, 4, 9], [2, 3, 10])` | `1, 2, 3, 4, 9, 10` |

## Laziness rules

The tests feed endless inputs such as `itertools.count()`, and inputs that fail the test when you read too far.

- Stages 1 to 4 return iterators, not lists, and read nothing until the first `next()`.
- Read only what you need. The first k records read the lines up to the k-th record's line. The first k windows of size s read s + k - 1 items. The first k chunks of n read k * n items. `merge_sorted` reads at most one item ahead in each stream.
- `sliding_windows` and `chunked` raise `ValueError` for a size below 1 at call time, before they read any item.
