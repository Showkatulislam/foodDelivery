import type { DomainEvent } from "./event.interface.js";

export type EventHandler<TEvent extends DomainEvent = DomainEvent> = (
    event: TEvent,
) => Promise<void> | void;
