import java.util.HashMap;
import java.util.Map;

/**
 * A hash map finds a key's node in O(1); a doubly linked list keeps the nodes in
 * recency order, so moving one to the front and dropping the back are O(1) too.
 * Outside an interview, new LinkedHashMap<>(16, 0.75f, true) with an overridden
 * removeEldestEntry gives you the same structure.
 */
final class LruCache<K, V> {
    private static final class Node<K, V> {
        final K key;
        V value;
        Node<K, V> prev;
        Node<K, V> next;

        Node(K key, V value) {
            this.key = key;
            this.value = value;
        }
    }

    private final int capacity;
    private final Map<K, Node<K, V>> nodes = new HashMap<>();
    // Sentinels, so linking and unlinking never deal with null neighbours.
    // head.next is the most recently used entry, tail.prev the least.
    private final Node<K, V> head = new Node<>(null, null);
    private final Node<K, V> tail = new Node<>(null, null);

    LruCache(int capacity) {
        if (capacity < 1) {
            throw new IllegalArgumentException("capacity must be at least 1, got " + capacity);
        }
        this.capacity = capacity;
        head.next = tail;
        tail.prev = head;
    }

    V get(K key) {
        Node<K, V> node = nodes.get(key);
        if (node == null) {
            return null;
        }
        unlink(node);
        pushFront(node);
        return node.value;
    }

    void put(K key, V value) {
        Node<K, V> node = nodes.get(key);
        if (node != null) {
            node.value = value;
            unlink(node);
            pushFront(node);
            return;
        }
        node = new Node<>(key, value);
        nodes.put(key, node);
        pushFront(node);
        if (nodes.size() > capacity) {
            Node<K, V> eldest = tail.prev;
            unlink(eldest);
            nodes.remove(eldest.key);
        }
    }

    int size() {
        return nodes.size();
    }

    private void pushFront(Node<K, V> node) {
        node.prev = head;
        node.next = head.next;
        head.next.prev = node;
        head.next = node;
    }

    private void unlink(Node<K, V> node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
    }
}
