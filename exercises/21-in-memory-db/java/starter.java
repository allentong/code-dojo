import java.util.List;
import java.util.Optional;

/**
 * An in-memory database of records. Each record has a key and string fields.
 * Every call gets a timestamp ts, and timestamps strictly increase from call to call.
 */
final class InMemoryDb {
    // TODO: add your fields

    /** Creates an empty database. */
    InMemoryDb() {
        throw new UnsupportedOperationException("TODO: implement InMemoryDb");
    }

    // Level 1

    /** Stores value in the record's field, replacing any previous value. */
    void set(long ts, String key, String field, String value) {
        throw new UnsupportedOperationException("TODO: implement set");
    }

    /** The field's value, or empty if the record or field doesn't exist. */
    Optional<String> get(long ts, String key, String field) {
        throw new UnsupportedOperationException("TODO: implement get");
    }

    /** Removes the field. Returns true if it existed. */
    boolean delete(long ts, String key, String field) {
        throw new UnsupportedOperationException("TODO: implement delete");
    }

    // Level 2

    /** The record's fields as "field(value)", sorted by field. Empty for a missing record. */
    List<String> scan(long ts, String key) {
        throw new UnsupportedOperationException("TODO: implement scan");
    }

    /** Like scan, but only the fields whose name starts with prefix. */
    List<String> scanPrefix(long ts, String key, String prefix) {
        throw new UnsupportedOperationException("TODO: implement scanPrefix");
    }

    // Level 3

    /** Like set, but the field only exists while ts <= t < ts + ttl. */
    void setWithTtl(long ts, String key, String field, String value, long ttl) {
        throw new UnsupportedOperationException("TODO: implement setWithTtl");
    }

    // Level 4

    /** Saves a snapshot. Returns how many records have at least one live field. */
    int backup(long ts) {
        throw new UnsupportedOperationException("TODO: implement backup");
    }

    /**
     * Replaces the database with the latest backup taken at or before backupTs.
     * Fields with a TTL get the lifetime they had left at backup time, counted from ts.
     */
    void restore(long ts, long backupTs) {
        throw new UnsupportedOperationException("TODO: implement restore");
    }
}
