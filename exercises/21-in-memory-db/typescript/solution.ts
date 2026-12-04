// A field lives while ts < expiresAt. Fields without a TTL use Infinity.
interface Field {
  value: string;
  expiresAt: number;
}

type Records = Map<string, Map<string, Field>>;

interface Backup {
  ts: number;
  records: Records;
}

// Copies the fields that are live at `from` and moves each expiry by
// `to - from`, so a field keeps the lifetime it had left. A backup is stored
// relative to time 0 (each expiry becomes the remaining lifetime), and a
// restore moves it forward to the restore time. Infinity stays Infinity.
function rebase(records: Records, from: number, to: number): Records {
  const copy: Records = new Map();
  for (const [key, fields] of records) {
    const kept = new Map<string, Field>();
    for (const [name, f] of fields) {
      if (from < f.expiresAt) kept.set(name, { value: f.value, expiresAt: f.expiresAt - from + to });
    }
    if (kept.size > 0) copy.set(key, kept);
  }
  return copy;
}

export class InMemoryDb {
  #records: Records = new Map();
  readonly #backups: Backup[] = []; // in ascending ts order

  set(ts: number, key: string, field: string, value: string): void {
    this.#put(key, field, { value, expiresAt: Infinity });
  }

  get(ts: number, key: string, field: string): string | undefined {
    return this.#live(ts, key, field)?.value;
  }

  delete(ts: number, key: string, field: string): boolean {
    const fields = this.#records.get(key);
    if (!fields || !this.#live(ts, key, field)) return false;
    fields.delete(field);
    if (fields.size === 0) this.#records.delete(key);
    return true;
  }

  scan(ts: number, key: string): string[] {
    return this.scanPrefix(ts, key, "");
  }

  scanPrefix(ts: number, key: string, prefix: string): string[] {
    const fields = this.#records.get(key);
    if (!fields) return [];
    const names = [...fields.keys()].filter((name) => name.startsWith(prefix)).sort();
    const out: string[] = [];
    for (const name of names) {
      const f = this.#live(ts, key, name);
      if (f) out.push(`${name}(${f.value})`);
    }
    return out;
  }

  setWithTtl(ts: number, key: string, field: string, value: string, ttl: number): void {
    this.#put(key, field, { value, expiresAt: ts + ttl });
  }

  backup(ts: number): number {
    const records = rebase(this.#records, ts, 0);
    this.#backups.push({ ts, records });
    return records.size;
  }

  restore(ts: number, backupTs: number): void {
    // Binary search for the last backup taken at or before backupTs.
    let lo = 0;
    let hi = this.#backups.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.#backups[mid].ts <= backupTs) lo = mid + 1;
      else hi = mid;
    }
    this.#records = rebase(this.#backups[lo - 1].records, 0, ts);
  }

  #put(key: string, field: string, f: Field): void {
    let fields = this.#records.get(key);
    if (!fields) {
      fields = new Map();
      this.#records.set(key, fields);
    }
    fields.set(field, f);
  }

  #live(ts: number, key: string, field: string): Field | undefined {
    const f = this.#records.get(key)?.get(field);
    return f && ts < f.expiresAt ? f : undefined;
  }
}
