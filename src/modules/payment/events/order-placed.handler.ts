import type { OrderPlacedEvent } from "../../events/order/order-placed.event.js";

export const handleOrderPlacedForPayment = async (event: OrderPlacedEvent): Promise<void> => {
    // Payment module will handle payment initialization here.

    console.log("[Payment Handler] Order placed:", {
        orderId: event.payload.orderId,
        amount: event.payload.totalAmount,
    });
};
