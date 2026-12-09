import type { OrderPlacedEvent } from "../../events/order/order-placed.event.js";

export const handleOrderPlacedNotification = async (event: OrderPlacedEvent): Promise<void> => {
    console.log("[Notification Handler] Customer notification:", {
        orderId: event.payload.orderId,
        customerId: event.payload.customerId,
    });
};
