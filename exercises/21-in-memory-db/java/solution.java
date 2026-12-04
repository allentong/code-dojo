import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;

final class InMemoryDb {
    /** The expiry of a field set without a TTL. */
    private static final long NEVER = Long.MAX_VALUE;

    /** A field's value. It lives while ts < expiresAt. */
    private record Field(String value, long expiresAt) {
        boolean liveAt(long ts) {
            return ts < expiresAt;
        }

        Field shifted(long delta) {
            return expiresAt == NEVER ? this : new Field(value, expiresAt + delta);
        }
    }

    /** Key -> field name -> field. A TreeMap keeps each record's fields sorted for the scans. */
    private Map<String, TreeMap<String, Field>> records = new HashMap<>();
    /** Backup time -> snapshot. */
    private final TreeMap<Long, Map<String, TreeMap<String, Field>>> backups = new TreeMap<>();

    void set(long ts, String key, String field, String value) {
        put(key, field, new Field(value, NEVER));
    }

    Optional<String> get(long ts, String key, String field) {
        return live(ts, key, field).map(Field::value);
    }

    boolean delete(long ts, String key, String field) {
        if (live(ts, key, field).isEmpty()) {
            return false;
        }
        TreeMap<String, Field> fields = records.get(key);
        fields.remove(field);
        if (fields.isEmpty()) {
            records.remove(key);
        }
        return true;
    }

    List<String> scan(long ts, String key) {
        return scanPrefix(ts, key, "");
    }

    List<String> scanPrefix(long ts, String key, String prefix) {
        TreeMap<String, Field> fields = records.get(key);
        if (fields == null) {
            return List.of();
        }
        List<String> out = new ArrayList<>();
        fields.forEach((name, f) -> {
            if (name.startsWith(prefix) && f.liveAt(ts)) {
                out.add(name + "(" + f.value() + ")");
            }
        });
        return out;
    }

    void setWithTtl(long ts, String key, String field, String value, long ttl) {
        put(key, field, new Field(value, ts + ttl));
    }

    int backup(long ts) {
        var snapshot = rebase(records, ts, 0);
        backups.put(ts, snapshot);
        return snapshot.size();
    }

    void restore(long ts, long backupTs) {
        records = rebase(backups.floorEntry(backupTs).getValue(), 0, ts);
    }

    private void put(String key, String field, Field f) {
        records.computeIfAbsent(key, k -> new TreeMap<>()).put(field, f);
    }

    private Optional<Field> live(long ts, String key, String field) {
        TreeMap<String, Field> fields = records.get(key);
        Field f = fields == null ? null : fields.get(field);
        return f != null && f.liveAt(ts) ? Optional.of(f) : Optional.empty();
    }

    /**
     * Copies the fields that are live at from and moves each expiry by
     * to - from, so a field keeps the lifetime it had left. A backup is stored
     * relative to time 0 (each expiry becomes the remaining lifetime), and a
     * restore moves it forward to the restore time.
     */
    private static Map<String, TreeMap<String, Field>> rebase(
            Map<String, TreeMap<String, Field>> source, long from, long to) {
        Map<String, TreeMap<String, Field>> copy = new HashMap<>();
        source.forEach((key, fields) -> {
            TreeMap<String, Field> kept = new TreeMap<>();
            fields.forEach((name, f) -> {
                if (f.liveAt(from)) {
                    kept.put(name, f.shifted(to - from));
                }
            });
            if (!kept.isEmpty()) {
                copy.put(key, kept);
            }
        });
        return copy;
    }
}
