import type { EventHandler } from "./event-handler.type.js";
import type { DomainEvent } from "./event.interface.js";

interface RegisteredEventHandler {
    name: string;
    handler: (event: DomainEvent) => Promise<void> | void;
}

export class EventDispatcher {
    private readonly hanlders: Map<string, Set<RegisteredEventHandler>> = new Map();

    public register<TEvent extends DomainEvent>(
        eventType: TEvent["eventType"],
        hanlder: EventHandler<TEvent>,
        hanlderName: string,
    ): void {
        const registeredHanlders = this.hanlders.get(eventType) ?? new Set();

        const wrapperHandler: RegisteredEventHandler = {
            name: hanlderName,
            handler: (event) => hanlder(event as TEvent),
        };

        registeredHanlders.add(wrapperHandler);
        this.hanlders.set(eventType, registeredHanlders);
    }
    public async dispatch(event: DomainEvent): Promise<void> {
        const registeredHanlders = this.hanlders.get(event.eventType);

        if (!registeredHanlders || registeredHanlders.size === 0) {
            return;
        }
        const results = await Promise.allSettled(
            Array.from(registeredHanlders).map((registeredHandler) =>
                registeredHandler.handler(event),
            ),
        );

        results.forEach((result) => {
            if (result.status === "rejected") {
                console.error(
                    `
                    [EventDispatcher] Handler failed for ${event.eventType}:`,
                    result.reason,
                );
            }
        });
    }
}

export const eventDispatcher = new EventDispatcher();
