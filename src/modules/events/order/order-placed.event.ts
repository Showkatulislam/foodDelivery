import type { DomainEvent } from "../event.interface.js";

export interface OrderPlacedPayload {
    orderId: string;
    customerId: string;
    restaurantId: string;
    totalAmount: string;
}

export type OrderPlacedEvent = DomainEvent<OrderPlacedPayload>;

export const ORDER_PLACED_EVENT = "OrderPlaced" as const;
