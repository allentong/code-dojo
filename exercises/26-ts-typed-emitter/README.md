# Typed event emitter (TypeScript)

Write an event emitter where the compiler checks event names and payload types.

```ts
type AppEvents = {
  login: { user: string };
  logout: undefined;
  count: number;
};

const bus = new Emitter<AppEvents>();
const off = bus.on("login", (p) => console.log(p.user)); // p is { user: string }
bus.emit("login", { user: "ada" });
bus.emit("logout");                // no payload for undefined events
bus.emit("login", { user: 42 });   // compile error
bus.emit("signup", {});            // compile error: unknown event
off();                             // unsubscribe
```

Behaviour:

- `on(event, handler)` registers a handler and returns a function that removes it. Calling that function twice is harmless.
- `once(event, handler)` registers a handler that runs at most once. It also returns an unsubscribe function.
- `emit(event, payload)` calls the event's handlers in the order they were added. Handlers see a snapshot: adding or removing handlers from inside a handler takes effect on the next `emit`.
- Registering the same function twice runs it twice.
- `listenerCount(event)` returns how many handlers are registered for that event.

The tests include compile-time checks written with `// @ts-expect-error`. The starter uses `any`, so your first run fails to compile: each error points at a line in `tests.ts` that your types should have rejected.
