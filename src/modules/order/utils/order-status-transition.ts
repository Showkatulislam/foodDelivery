import { OrderStatus } from "../../../../generated/prisma/client.js";

import { AppError } from "../../../shared/errors/app-error.js";

const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
    [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],

    [OrderStatus.CONFIRMED]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],

    [OrderStatus.PREPARING]: [OrderStatus.READY_FOR_PICKUP, OrderStatus.CANCELLED],

    [OrderStatus.READY_FOR_PICKUP]: [OrderStatus.OUT_FOR_DELIVERY],

    [OrderStatus.OUT_FOR_DELIVERY]: [OrderStatus.DELIVERED],

    [OrderStatus.DELIVERED]: [],

    [OrderStatus.CANCELLED]: [],
};

export const canTransitionOrderStatus = (
    currentStatus: OrderStatus,
    nextStatus: OrderStatus,
): boolean => {
    return ORDER_STATUS_TRANSITIONS[currentStatus].includes(nextStatus);
};

export const validateOrderStatusTransition = (
    currentStatus: OrderStatus,
    nextStatus: OrderStatus,
): void => {
    if (!canTransitionOrderStatus(currentStatus, nextStatus)) {
        throw new AppError(
            `Order cannot transition from ${currentStatus} to ${nextStatus}.`,
            400,
            "INVALID_ORDER_STATUS_TRANSITION",
        );
    }
};
