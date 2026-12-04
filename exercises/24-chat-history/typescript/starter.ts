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
  // TODO: add your fields.

  // Level 1

  /** Stores a new message and returns its id. Ids come from one counter starting at 1. */
  post(channel: string, author: string, text: string): number {
    throw new Error("TODO: implement post");
  }

  /** Replaces the text and marks the message edited. False if missing, removed or not by `author`. */
  edit(id: number, author: string, text: string): boolean {
    throw new Error("TODO: implement edit");
  }

  /** Deletes the message. False if missing, already removed or not by `author`. */
  remove(id: number, author: string): boolean {
    throw new Error("TODO: implement remove");
  }

  /** The message as a plain object, or undefined if it is missing or removed. */
  get(id: number): Message | undefined {
    throw new Error("TODO: implement get");
  }

  // Level 2

  /** One page of the channel's live messages, newest first. `limit` is clamped to 1..100. */
  history(channel: string, limit: number, cursor?: Cursor): Message[] {
    throw new Error("TODO: implement history");
  }

  // Level 3

  /** Records that `user` has read `channel` up to `id`. Never moves backwards. */
  markRead(user: string, channel: string, id: number): void {
    throw new Error("TODO: implement markRead");
  }

  /** Live messages above the user's last read id, not written by the user. */
  unreadCount(user: string, channel: string): number {
    throw new Error("TODO: implement unreadCount");
  }

  /** Ids of the user's unread messages that mention `@user`, newest first. */
  mentions(user: string, channel: string): number[] {
    throw new Error("TODO: implement mentions");
  }
}
