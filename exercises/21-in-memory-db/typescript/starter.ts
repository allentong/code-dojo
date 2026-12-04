// An in-memory database of records. Each record has a key and string fields.
// Every call gets a timestamp `ts`, and timestamps strictly increase from call to call.
export class InMemoryDb {
  // TODO: add your fields.

  // Level 1

  // Store `value` in the record's `field`, replacing any previous value.
  set(ts: number, key: string, field: string, value: string): void {
    throw new Error("TODO: implement set");
  }

  // The field's value, or undefined if the record or field doesn't exist.
  get(ts: number, key: string, field: string): string | undefined {
    throw new Error("TODO: implement get");
  }

  // Remove the field. Return true if it existed, false otherwise.
  delete(ts: number, key: string, field: string): boolean {
    throw new Error("TODO: implement delete");
  }

  // Level 2

  // The record's fields as "field(value)", sorted by field. [] for a missing record.
  scan(ts: number, key: string): string[] {
    throw new Error("TODO: implement scan");
  }

  // Like scan, but only the fields whose name starts with `prefix`.
  scanPrefix(ts: number, key: string, prefix: string): string[] {
    throw new Error("TODO: implement scanPrefix");
  }

  // Level 3

  // Like set, but the field only exists while ts <= t < ts + ttl.
  setWithTtl(ts: number, key: string, field: string, value: string, ttl: number): void {
    throw new Error("TODO: implement setWithTtl");
  }

  // Level 4

  // Save a snapshot. Return how many records have at least one live field.
  backup(ts: number): number {
    throw new Error("TODO: implement backup");
  }

  // Replace the database with the latest backup taken at or before `backupTs`.
  // Fields with a TTL get the lifetime they had left at backup time, counted from `ts`.
  restore(ts: number, backupTs: number): void {
    throw new Error("TODO: implement restore");
  }
}
