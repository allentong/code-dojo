import { eq, run, test } from "./dojo.js";
import { Emitter } from "./solution.js";

type AppEvents = {
  login: { user: string };
  logout: undefined;
  count: number;
};

// Compile-time checks. This function never runs: tsc checks it. Each line
// under `@ts-expect-error` must be rejected by your types, and every other
// line must compile.
function typeChecks(bus: Emitter<AppEvents>): void {
  bus.emit("login", { user: "ada" });
  bus.emit("logout");
  bus.emit("count", 3);
  bus.on("login", (p) => {
    const user: string = p.user;
    // @ts-expect-error p.user is a string, so p must not be `any`
    const wrong: number = p.user;
  });
  bus.once("count", (n) => {
    const value: number = n;
  });
  bus.listenerCount("logout");

  // @ts-expect-error unknown event
  bus.emit("signup", {});
  // @ts-expect-error wrong payload type
  bus.emit("login", { user: 42 });
  // @ts-expect-error login needs a payload
  bus.emit("login");
  // @ts-expect-error the handler for count gets a number, not a string
  bus.on("count", (n: string) => {});
  // @ts-expect-error unknown event
  bus.on("signup", () => {});
  // @ts-expect-error unknown event
  bus.once("signup", () => {});
  // @ts-expect-error unknown event
  bus.listenerCount("signup");
}

test("on and emit deliver the payload", () => {
  const bus = new Emitter<AppEvents>();
  const users: string[] = [];
  bus.on("login", (p) => users.push(p.user));
  bus.emit("login", { user: "ada" });
  bus.emit("login", { user: "bob" });
  eq(users, ["ada", "bob"]);
});

test("handlers run in registration order", () => {
  const bus = new Emitter<AppEvents>();
  const calls: string[] = [];
  bus.on("count", () => calls.push("first"));
  bus.on("count", () => calls.push("second"));
  bus.on("count", () => calls.push("third"));
  bus.emit("count", 1);
  eq(calls, ["first", "second", "third"]);
});

test("unsubscribe removes only that handler and is idempotent", () => {
  const bus = new Emitter<AppEvents>();
  const calls: string[] = [];
  const offA = bus.on("count", () => calls.push("a"));
  bus.on("count", () => calls.push("b"));
  offA();
  offA();
  bus.emit("count", 1);
  eq(calls, ["b"]);
  eq(bus.listenerCount("count"), 1);
});

test("once runs at most once", () => {
  const bus = new Emitter<AppEvents>();
  const seen: number[] = [];
  bus.once("count", (n) => seen.push(n));
  bus.emit("count", 1);
  bus.emit("count", 2);
  eq(seen, [1]);
});

test("once can be cancelled before it fires", () => {
  const bus = new Emitter<AppEvents>();
  const seen: number[] = [];
  const off = bus.once("count", (n) => seen.push(n));
  off();
  bus.emit("count", 1);
  eq(seen, []);
  eq(bus.listenerCount("count"), 0);
});

test("emit with no handlers does nothing", () => {
  const bus = new Emitter<AppEvents>();
  bus.emit("login", { user: "ada" });
  bus.emit("logout");
  eq(bus.listenerCount("login"), 0);
});

test("listenerCount tracks on, off and once", () => {
  const bus = new Emitter<AppEvents>();
  eq(bus.listenerCount("count"), 0, "initially");
  const off = bus.on("count", () => {});
  bus.once("count", () => {});
  eq(bus.listenerCount("count"), 2, "after on and once");
  off();
  eq(bus.listenerCount("count"), 1, "after off");
  bus.emit("count", 1);
  eq(bus.listenerCount("count"), 0, "after the once handler fired");
});

test("the same function registered twice runs twice", () => {
  const bus = new Emitter<AppEvents>();
  const calls: string[] = [];
  const f = () => calls.push("f");
  const offFirst = bus.on("logout", f);
  bus.on("logout", () => calls.push("g"));
  const offSecond = bus.on("logout", f);
  bus.emit("logout");
  eq(calls, ["f", "g", "f"], "both registrations run");

  calls.length = 0;
  offSecond();
  bus.emit("logout");
  eq(calls, ["f", "g"], "removing the second registration keeps the first");

  calls.length = 0;
  offFirst();
  bus.emit("logout");
  eq(calls, ["g"], "after removing both");
});

test("a handler added during emit runs from the next emit", () => {
  const bus = new Emitter<AppEvents>();
  const calls: string[] = [];
  bus.on("count", (n) => {
    calls.push(`outer ${n}`);
    bus.on("count", (m) => calls.push(`inner ${m}`));
  });
  bus.emit("count", 1);
  eq(calls, ["outer 1"], "first emit");
  bus.emit("count", 2);
  eq(calls, ["outer 1", "outer 2", "inner 2"], "second emit");
});

test("a handler removed during emit still runs this time", () => {
  const bus = new Emitter<AppEvents>();
  const calls: string[] = [];
  bus.on("count", () => {
    calls.push("first");
    offSecond();
  });
  const offSecond = bus.on("count", () => calls.push("second"));
  bus.emit("count", 1);
  eq(calls, ["first", "second"], "first emit");
  bus.emit("count", 2);
  eq(calls, ["first", "second", "first"], "second emit");
});

test("events are independent", () => {
  const bus = new Emitter<AppEvents>();
  const calls: string[] = [];
  bus.on("login", () => calls.push("login"));
  bus.on("count", () => calls.push("count"));
  bus.emit("count", 1);
  eq(calls, ["count"]);
  eq(bus.listenerCount("login"), 1);
  eq(bus.listenerCount("logout"), 0);
});

test("an event without a payload delivers undefined", () => {
  const bus = new Emitter<AppEvents>();
  const payloads: unknown[] = [];
  bus.on("logout", (p) => payloads.push(p));
  bus.emit("logout");
  eq(payloads, [undefined]);
});

await run();
