import { randomUUID } from 'node:crypto';

export type LoopEvent = {
  id: string;
  type: string;
  at: string;
  payload: unknown;
};

type LoopEventListener = (event: LoopEvent) => void;

export type PublishLoopEventInput = {
  type: string;
  payload?: unknown;
  at?: string;
  id?: string;
};

export function createLoopEventBroker() {
  const listeners = new Set<LoopEventListener>();

  return {
    publish(input: PublishLoopEventInput): LoopEvent {
      const event: LoopEvent = {
        id: input.id?.trim() || randomUUID(),
        type: input.type.trim(),
        at: input.at?.trim() || new Date().toISOString(),
        payload: input.payload ?? {},
      };

      for (const listener of listeners) {
        listener(event);
      }

      return event;
    },
    subscribe(listener: LoopEventListener): () => void {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    listenerCount(): number {
      return listeners.size;
    },
  };
}
