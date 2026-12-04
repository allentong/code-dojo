import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.NavigableSet;
import java.util.Optional;
import java.util.TreeSet;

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
    private int nextId = 1;
    private final Map<Integer, Message> messages = new HashMap<>();
    // Live ids per channel. A TreeSet keeps them sorted and removes in O(log n).
    private final Map<String, TreeSet<Integer>> channels = new HashMap<>();
    // channel -> user -> highest id marked read
    private final Map<String, Map<String, Integer>> lastRead = new HashMap<>();

    // Level 1

    int post(String channel, String author, String text) {
        int id = nextId++;
        messages.put(id, new Message(id, channel, author, text, false));
        channels.computeIfAbsent(channel, c -> new TreeSet<>()).add(id);
        return id;
    }

    boolean edit(int id, String author, String text) {
        Message message = messages.get(id);
        if (message == null || !message.author().equals(author)) {
            return false;
        }
        messages.put(id, new Message(id, message.channel(), author, text, true));
        return true;
    }

    boolean remove(int id, String author) {
        Message message = messages.get(id);
        if (message == null || !message.author().equals(author)) {
            return false;
        }
        messages.remove(id);
        channels.get(message.channel()).remove(id);
        return true;
    }

    Optional<Message> get(int id) {
        return Optional.ofNullable(messages.get(id));
    }

    // Level 2

    List<Message> history(String channel, int limit, Cursor cursor) {
        NavigableSet<Integer> ids = channels.getOrDefault(channel, new TreeSet<>());
        int size = Math.max(1, Math.min(100, limit));
        Iterator<Integer> walk = switch (cursor) {
            case Cursor.Latest() -> ids.descendingIterator();
            case Cursor.Before(int before) -> ids.headSet(before, false).descendingIterator();
            case Cursor.After(int after) -> ids.tailSet(after, false).iterator();
        };
        List<Message> page = new ArrayList<>();
        while (walk.hasNext() && page.size() < size) {
            page.add(messages.get(walk.next()));
        }
        if (cursor instanceof Cursor.After) {
            Collections.reverse(page); // collected oldest first
        }
        return page;
    }

    // Level 3

    void markRead(String user, String channel, int id) {
        lastRead.computeIfAbsent(channel, c -> new HashMap<>()).merge(user, id, Math::max);
    }

    int unreadCount(String user, String channel) {
        return unread(user, channel).size();
    }

    List<Integer> mentions(String user, String channel) {
        return unread(user, channel).stream()
                .filter(m -> mentionsUser(m.text(), user))
                .map(Message::id)
                .toList();
    }

    /** Live messages by others above the user's last read id, newest first. */
    private List<Message> unread(String user, String channel) {
        int last = lastRead.getOrDefault(channel, Map.of()).getOrDefault(user, 0);
        List<Message> unread = new ArrayList<>();
        for (int id : channels.getOrDefault(channel, new TreeSet<>()).tailSet(last, false).descendingSet()) {
            Message message = messages.get(id);
            if (!message.author().equals(user)) {
                unread.add(message);
            }
        }
        return unread;
    }

    /** True if text has "@user" followed by the end or a character that can't continue a name. */
    private static boolean mentionsUser(String text, String user) {
        String tag = "@" + user;
        for (int at = text.indexOf(tag); at != -1; at = text.indexOf(tag, at + 1)) {
            int end = at + tag.length();
            if (end == text.length() || !isNameChar(text.charAt(end))) {
                return true;
            }
        }
        return false;
    }

    private static boolean isNameChar(char c) {
        return c == '_' || (c >= '0' && c <= '9') || (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
    }
}
