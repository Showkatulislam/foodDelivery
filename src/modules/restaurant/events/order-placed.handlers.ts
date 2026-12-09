import type { OrderPlacedEvent } from "../../events/order/order-placed.event.js";

export const handlerOrderPlacedForRestaurant = async (event: OrderPlacedEvent): Promise<void> => {
    console.log("[Restaurant Handler] New order received:", {
        orderId: event.payload.orderId,
        restaurantId: event.payload.restaurantId,
    });
};
