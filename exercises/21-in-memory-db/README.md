# In-memory database

You're building the storage layer of a small key-value service. The database holds records. Each record has a key and a set of named fields, and every field holds a string.

The task has four levels. Each level adds to the API of the one before, so finish a level before you read the next. A level's tests start with `L1 `, `L2 `, and so on.

Every call gets a timestamp `ts`, a 64-bit integer. Timestamps strictly increase from one call to the next. Levels 1 and 2 don't use them yet.

## Level 1: fields

- `set(ts, key, field, value)` stores `value` in the record's `field`. It creates the record if needed and replaces any previous value.
- `get(ts, key, field)` returns the value, or none if the record or the field doesn't exist.
- `delete(ts, key, field)` removes the field and returns true. It returns false if the field wasn't there.

```
set(1, "user-1", "name", "ada")
get(2, "user-1", "name")       -> "ada"
get(3, "user-1", "city")       -> none
delete(4, "user-1", "name")    -> true
delete(5, "user-1", "name")    -> false
```

## Level 2: scans

- `scan(ts, key)` returns all of the record's fields as `"field(value)"` strings, sorted by field name.
- `scanPrefix(ts, key, prefix)` does the same for the fields whose name starts with `prefix`. An empty prefix matches every field.

A missing record gives an empty list.

```
set(1, "user-1", "name", "ada")
set(2, "user-1", "city", "london")
set(3, "user-1", "age", "36")
scan(4, "user-1")              -> ["age(36)", "city(london)", "name(ada)"]
scanPrefix(5, "user-1", "c")   -> ["city(london)"]
scan(6, "user-2")              -> []
```

## Level 3: time to live

- `setWithTtl(ts, key, field, value, ttl)` works like `set`, but the field only exists while `ts <= t < ts + ttl`. `ttl` is at least 1.
- An expired field acts as if it isn't there: `get` returns none, `delete` returns false and scans leave it out.
- A plain `set` on a field removes its TTL. A `setWithTtl` replaces both the value and the TTL.

```
setWithTtl(10, "session-1", "token", "abc", 5)    lives while 10 <= t < 15
get(14, "session-1", "token")  -> "abc"
get(15, "session-1", "token")  -> none
```

You can remove expired fields eagerly or skip them when you read. Either works.

## Level 4: backup and restore

- `backup(ts)` saves a snapshot of the whole database and returns how many records have at least one live field.
- `restore(ts, backupTs)` replaces the database with the latest backup taken at or before `backupTs`. Such a backup always exists. Backups stay available after a restore, so you can restore the same one again.
- A field with a TTL keeps the lifetime it had left at backup time, counted again from the restore's `ts`.

```
setWithTtl(10, "session-1", "token", "abc", 20)   expires at 30
backup(15)                     -> 1        15 units left
restore(40, 15)                             now expires at 40 + 15 = 55
get(54, "session-1", "token")  -> "abc"
get(55, "session-1", "token")  -> none
```

## Size

The last test makes 100,000 mixed calls on 2,000 records with up to 50 fields each, including a few backups and restores. Each call should touch only the record it names. A single flat list of all fields won't finish in time, and neither will a sweep of the whole database for expired fields on every call.

In Haskell the database is a persistent value. Functions that change it return the new database, paired with the result when there is one.
