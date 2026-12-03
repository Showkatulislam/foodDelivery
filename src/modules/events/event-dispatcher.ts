import type { DomainEvent } from "./event.interface.js";
import type { EventHandler } from "./event-handler.type.js";

type RegisteredEventHandler = (event: DomainEvent) => Promise<void> | void;

export class EventDispatcher {
    private readonly handlers: Map<string, Set<RegisteredEventHandler>> = new Map();

    public register<TEvent extends DomainEvent>(
        eventType: TEvent["eventType"],
        handler: EventHandler<TEvent>,
    ): void {
        const registeredHandlers = this.handlers.get(eventType) ?? new Set();

        const wrappedHandler: RegisteredEventHandler = (event) => {
            return handler(event as TEvent);
        };

        registeredHandlers.add(wrappedHandler);

        this.handlers.set(eventType, registeredHandlers);
    }

    public async dispatch(event: DomainEvent): Promise<void> {
        const registeredHandlers = this.handlers.get(event.eventType);

        if (!registeredHandlers || registeredHandlers.size === 0) {
            return;
        }

        await Promise.all(Array.from(registeredHandlers).map((handler) => handler(event)));
    }
}

export const eventDispatcher = new EventDispatcher();
