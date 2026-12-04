type Handler<T> = (payload: T) => void;

export class Emitter<Events extends Record<string, unknown>> {
  // A Map can't give each key its own value type, so handlers are stored with
  // the payload type erased. #handlers restores it for one event.
  readonly #handlersByEvent = new Map<keyof Events, Handler<never>[]>();

  on<K extends keyof Events>(event: K, handler: Handler<Events[K]>): () => void {
    // A fresh wrapper per call keeps registrations of the same function apart.
    const registration: Handler<Events[K]> = (payload) => handler(payload);
    const handlers = this.#handlers(event);
    handlers.push(registration);
    return () => {
      const index = handlers.indexOf(registration);
      if (index !== -1) handlers.splice(index, 1);
    };
  }

  once<K extends keyof Events>(event: K, handler: Handler<Events[K]>): () => void {
    // `fired` covers a nested emit whose snapshot still holds this handler.
    let fired = false;
    const off = this.on(event, (payload) => {
      if (fired) return;
      fired = true;
      off();
      handler(payload);
    });
    return off;
  }

  emit<K extends keyof Events>(event: K, ...args: Events[K] extends undefined ? [] : [payload: Events[K]]): void {
    const payload = args[0] as Events[K];
    // Iterate over a copy, so handlers added or removed now apply to the next emit.
    for (const handler of [...this.#handlers(event)]) handler(payload);
  }

  listenerCount(event: keyof Events): number {
    return this.#handlersByEvent.get(event)?.length ?? 0;
  }

  #handlers<K extends keyof Events>(event: K): Handler<Events[K]>[] {
    let handlers = this.#handlersByEvent.get(event) as Handler<Events[K]>[] | undefined;
    if (handlers === undefined) {
      handlers = [];
      this.#handlersByEvent.set(event, handlers);
    }
    return handlers;
  }
}
