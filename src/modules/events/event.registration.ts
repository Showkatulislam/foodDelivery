import { handleOrderPlacedNotification } from "../notifications/events/order-placed.handler.js";
import { handleOrderPlacedForPayment } from "../payment/events/order-placed.handler.js";
import { handlerOrderPlacedForRestaurant } from "../restaurant/events/order-placed.handlers.js";

import { eventDispatcher } from "./event-dispatcher.js";
import { ORDER_PLACED_EVENT } from "./order/order-placed.event.js";

export const registerEventHandlers = (): void => {
    eventDispatcher.register(ORDER_PLACED_EVENT, handleOrderPlacedForPayment, "PaymentHandler");

    eventDispatcher.register(
        ORDER_PLACED_EVENT,
        handlerOrderPlacedForRestaurant,
        "RestaurantHandler",
    );

    eventDispatcher.register(
        ORDER_PLACED_EVENT,
        handleOrderPlacedNotification,
        "NotificationHandler",
    );
};
