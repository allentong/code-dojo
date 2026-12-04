// An event emitter whose event names and payload types come from `Events`,
// e.g. Emitter<{ login: { user: string }; logout: undefined }>.
// The `any` types below are placeholders: replace them so the compiler checks
// event names and payloads.
export class Emitter<Events> {
  // Register `handler` for `event`. Returns a function that removes it;
  // calling that function again does nothing.
  on(event: any, handler: (payload: any) => void): () => void {
    throw new Error("TODO: implement on");
  }

  // Like `on`, but the handler runs at most once.
  once(event: any, handler: (payload: any) => void): () => void {
    throw new Error("TODO: implement once");
  }

  // Call the event's handlers in registration order. Events whose payload type
  // is undefined are emitted without a payload: emit("logout").
  emit(event: any, payload?: any): void {
    throw new Error("TODO: implement emit");
  }

  // How many handlers are registered for `event`.
  listenerCount(event: any): number {
    throw new Error("TODO: implement listenerCount");
  }
}
