import { randomUUID } from "node:crypto";
import type { OrderPlacedEvent, OrderPlacedPayload } from "./order-placed.event.js";

export const createOrderPlacedEvent = (payload: OrderPlacedPayload): OrderPlacedEvent => {
    return {
        eventId: randomUUID(),
        eventType: "OrderPlaced",
        occurredAt: new Date(),
        payload,
    };
};
