import type { EventHandler } from "./event-handler.type.js";
import type { DomainEvent } from "./event.interface.js";

interface RegisteredEventHandler {
    name: string;
    handler: (event: DomainEvent) => Promise<void> | void;
}

export class EventDispatcher {
    private readonly handlers: Map<string, Set<RegisteredEventHandler>> = new Map();

    public register<TEvent extends DomainEvent>(
        eventType: TEvent["eventType"],
        handler: EventHandler<TEvent>,
        handlerName: string,
    ): void {
        const registeredHandlers = this.handlers.get(eventType) ?? new Set();

        const wrapperHandler: RegisteredEventHandler = {
            name: handlerName,
            handler: (event) => handler(event as TEvent),
        };

        registeredHandlers.add(wrapperHandler);
        this.handlers.set(eventType, registeredHandlers);
    }

    public async dispatch(event: DomainEvent): Promise<void> {
        const registeredHandlers = this.handlers.get(event.eventType);

        if (!registeredHandlers || registeredHandlers.size === 0) {
            return;
        }

        const handlers = Array.from(registeredHandlers);

        const results = await Promise.allSettled(
            handlers.map(({ handler }) => Promise.resolve().then(() => handler(event))),
        );

        results.forEach((result, index) => {
            if (result.status === "rejected") {
                console.error(
                    `[EventDispatcher] ${handlers[index]?.name} failed for ${event.eventType}:`,
                    result.reason,
                );
            }
        });
    }
}

export const eventDispatcher = new EventDispatcher();
