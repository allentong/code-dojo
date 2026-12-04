export interface Message {
  readonly id: number;
  readonly channel: string;
  readonly author: string;
  readonly text: string;
  readonly edited: boolean;
}

/** Which page `history` returns. Leave it out for the newest messages. */
export type Cursor = { before: number } | { after: number };

export class ChatStore {
  #nextId = 1;
  // Live messages only. Stored objects are never mutated, so callers can keep them.
  readonly #messages = new Map<number, Message>();
  // Every id posted to each channel, ascending. Removed ids stay; history skips them.
  readonly #channelIds = new Map<string, number[]>();
  // channel -> user -> highest id marked read
  readonly #lastRead = new Map<string, Map<string, number>>();

  // Level 1

  post(channel: string, author: string, text: string): number {
    const id = this.#nextId++;
    this.#messages.set(id, { id, channel, author, text, edited: false });
    const ids = this.#channelIds.get(channel);
    if (ids) ids.push(id);
    else this.#channelIds.set(channel, [id]);
    return id;
  }

  edit(id: number, author: string, text: string): boolean {
    const message = this.#messages.get(id);
    if (message?.author !== author) return false;
    this.#messages.set(id, { ...message, text, edited: true });
    return true;
  }

  remove(id: number, author: string): boolean {
    if (this.#messages.get(id)?.author !== author) return false;
    this.#messages.delete(id);
    return true;
  }

  get(id: number): Message | undefined {
    return this.#messages.get(id);
  }

  // Level 2

  history(channel: string, limit: number, cursor?: Cursor): Message[] {
    const ids = this.#channelIds.get(channel) ?? [];
    const size = Math.min(100, Math.max(1, limit));
    const page: Message[] = [];
    if (cursor && "after" in cursor) {
      // Collect the oldest ids above the cursor, then flip to newest first.
      for (let i = lowerBound(ids, cursor.after + 1); i < ids.length && page.length < size; i++) {
        const message = this.#messages.get(ids[i]);
        if (message) page.push(message);
      }
      return page.reverse();
    }
    const end = cursor ? lowerBound(ids, cursor.before) : ids.length;
    for (let i = end - 1; i >= 0 && page.length < size; i--) {
      const message = this.#messages.get(ids[i]);
      if (message) page.push(message);
    }
    return page;
  }

  // Level 3

  markRead(user: string, channel: string, id: number): void {
    let readers = this.#lastRead.get(channel);
    if (!readers) {
      readers = new Map();
      this.#lastRead.set(channel, readers);
    }
    readers.set(user, Math.max(readers.get(user) ?? 0, id));
  }

  unreadCount(user: string, channel: string): number {
    return this.#unread(user, channel).length;
  }

  mentions(user: string, channel: string): number[] {
    return this.#unread(user, channel)
      .filter((m) => mentionsUser(m.text, user))
      .map((m) => m.id);
  }

  /** Unread messages by others, newest first. */
  #unread(user: string, channel: string): Message[] {
    const ids = this.#channelIds.get(channel) ?? [];
    const lastRead = this.#lastRead.get(channel)?.get(user) ?? 0;
    const unread: Message[] = [];
    for (let i = ids.length - 1; i >= 0 && ids[i] > lastRead; i--) {
      const message = this.#messages.get(ids[i]);
      if (message && message.author !== user) unread.push(message);
    }
    return unread;
  }
}

/** First index whose id is >= target (ids.length if none). */
function lowerBound(ids: number[], target: number): number {
  let lo = 0;
  let hi = ids.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (ids[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** True if text contains "@user" followed by the end or a character that can't continue a name. */
function mentionsUser(text: string, user: string): boolean {
  const tag = `@${user}`;
  for (let at = text.indexOf(tag); at !== -1; at = text.indexOf(tag, at + 1)) {
    const next = text.charAt(at + tag.length);
    if (!/^[A-Za-z0-9_]$/.test(next)) return true;
  }
  return false;
}
