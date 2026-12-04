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

- `on(event, handler)` registers a handler and returns a function that removes it. Calling it a second time does nothing.
- `once(event, handler)` registers a handler that runs at most once. It also returns an unsubscribe function.
- `emit(event, payload)` calls the event's handlers in the order they were added. Each `emit` runs over a snapshot of the handlers, so a handler that adds or removes handlers changes the next `emit`, not this one.
- Registering the same function twice runs it twice.
- `listenerCount(event)` returns how many handlers are registered for that event.

The tests include compile-time checks written with `// @ts-expect-error`. The starter uses `any`, so your first run fails to compile. Each error points at a line in `tests.ts` that your types should have rejected.
