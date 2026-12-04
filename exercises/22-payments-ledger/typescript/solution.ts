// Amounts are integer cents. Every public method first runs the scheduled
// payments that are due at its timestamp, then does its own work.

interface Account {
  balance: number;
  outgoing: number;
}

interface OnceCall {
  from: string;
  to: string;
  cents: number;
  result: number | null;
}

interface Payment {
  id: string;
  seq: number;
  owner: string;
  cents: number;
  due: number;
}

export class Ledger {
  readonly #accounts = new Map<string, Account>();
  readonly #onceCalls = new Map<string, OnceCall>();
  readonly #pending = new Map<string, Payment>();
  readonly #queue = new MinHeap<Payment>((a, b) => a.due - b.due || a.seq - b.seq);
  #paymentCount = 0;

  createAccount(ts: number, id: string): boolean {
    this.#runDuePayments(ts);
    if (this.#accounts.has(id)) return false;
    this.#accounts.set(id, { balance: 0, outgoing: 0 });
    return true;
  }

  deposit(ts: number, id: string, cents: number): number | null {
    this.#runDuePayments(ts);
    const account = this.#accounts.get(id);
    if (!account) return null;
    account.balance += cents;
    return account.balance;
  }

  transfer(ts: number, from: string, to: string, cents: number): number | null {
    this.#runDuePayments(ts);
    return this.#move(from, to, cents);
  }

  topSpenders(ts: number, n: number): string[] {
    this.#runDuePayments(ts);
    return [...this.#accounts]
      .sort(([idA, a], [idB, b]) => b.outgoing - a.outgoing || (idA < idB ? -1 : 1))
      .slice(0, n)
      .map(([id, account]) => `${id}(${account.outgoing})`);
  }

  transferOnce(ts: number, key: string, from: string, to: string, cents: number): number | null {
    this.#runDuePayments(ts);
    const earlier = this.#onceCalls.get(key);
    if (earlier) {
      const same = earlier.from === from && earlier.to === to && earlier.cents === cents;
      return same ? earlier.result : null;
    }
    const result = this.#move(from, to, cents);
    this.#onceCalls.set(key, { from, to, cents, result });
    return result;
  }

  schedulePayment(ts: number, id: string, cents: number, delay: number): string | null {
    this.#runDuePayments(ts);
    if (!this.#accounts.has(id)) return null;
    const seq = ++this.#paymentCount;
    const payment: Payment = { id: `payment${seq}`, seq, owner: id, cents, due: ts + delay };
    this.#pending.set(payment.id, payment);
    this.#queue.push(payment);
    return payment.id;
  }

  cancelPayment(ts: number, id: string, paymentId: string): boolean {
    this.#runDuePayments(ts);
    const payment = this.#pending.get(paymentId);
    if (!payment || payment.owner !== id) return false;
    // The heap keeps the entry; #runDuePayments skips ids that are no longer pending.
    this.#pending.delete(paymentId);
    return true;
  }

  #move(from: string, to: string, cents: number): number | null {
    const source = this.#accounts.get(from);
    const target = this.#accounts.get(to);
    if (!source || !target || from === to || source.balance < cents) return null;
    source.balance -= cents;
    source.outgoing += cents;
    target.balance += cents;
    return source.balance;
  }

  #runDuePayments(ts: number): void {
    for (let next = this.#queue.peek(); next && next.due <= ts; next = this.#queue.peek()) {
      this.#queue.pop();
      if (!this.#pending.delete(next.id)) continue; // cancelled
      const account = this.#accounts.get(next.owner);
      if (account && account.balance >= next.cents) {
        account.balance -= next.cents;
        account.outgoing += next.cents;
      }
    }
  }
}

// A binary min-heap: the smallest item by `compare` sits at index 0.
class MinHeap<T> {
  readonly #items: T[] = [];
  readonly #compare: (a: T, b: T) => number;

  constructor(compare: (a: T, b: T) => number) {
    this.#compare = compare;
  }

  peek(): T | undefined {
    return this.#items[0];
  }

  push(item: T): void {
    const items = this.#items;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.#compare(items[i], items[parent]) >= 0) break;
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  pop(): T | undefined {
    const items = this.#items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0 && last !== undefined) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < items.length && this.#compare(items[left], items[smallest]) < 0) smallest = left;
        if (right < items.length && this.#compare(items[right], items[smallest]) < 0) smallest = right;
        if (smallest === i) break;
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return top;
  }
}
