import java.util.List;
import java.util.Optional;

record Message(int id, String channel, String author, String text, boolean edited) {}

/** Which page history returns. */
sealed interface Cursor {
    /** The newest messages. */
    record Latest() implements Cursor {}

    /** The newest messages with an id below this one. */
    record Before(int id) implements Cursor {}

    /** The oldest messages with an id above this one. */
    record After(int id) implements Cursor {}

    static Cursor latest() {
        return new Latest();
    }

    static Cursor before(int id) {
        return new Before(id);
    }

    static Cursor after(int id) {
        return new After(id);
    }
}

final class ChatStore {
    // TODO: add your fields

    /** Creates an empty store. Ids start at 1. */
    ChatStore() {
        throw new UnsupportedOperationException("TODO: implement ChatStore");
    }

    // Level 1

    /** Stores a new message and returns its id. */
    int post(String channel, String author, String text) {
        throw new UnsupportedOperationException("TODO: implement post");
    }

    /** Replaces the text and marks the message edited. False if missing, removed or not by author. */
    boolean edit(int id, String author, String text) {
        throw new UnsupportedOperationException("TODO: implement edit");
    }

    /** Deletes the message. Same rules as edit. */
    boolean remove(int id, String author) {
        throw new UnsupportedOperationException("TODO: implement remove");
    }

    /** The message, or empty if it is missing or removed. */
    Optional<Message> get(int id) {
        throw new UnsupportedOperationException("TODO: implement get");
    }

    // Level 2

    /** One page of the channel's live messages, newest first. limit is clamped to 1..100. */
    List<Message> history(String channel, int limit, Cursor cursor) {
        throw new UnsupportedOperationException("TODO: implement history");
    }

    // Level 3

    /** Records that user has read channel up to id. Never moves backwards. */
    void markRead(String user, String channel, int id) {
        throw new UnsupportedOperationException("TODO: implement markRead");
    }

    /** Live messages above the user's last read id, not written by the user. */
    int unreadCount(String user, String channel) {
        throw new UnsupportedOperationException("TODO: implement unreadCount");
    }

    /** Ids of the user's unread messages that mention "@user", newest first. */
    List<Integer> mentions(String user, String channel) {
        throw new UnsupportedOperationException("TODO: implement mentions");
    }
}
