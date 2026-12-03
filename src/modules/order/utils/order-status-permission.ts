import { OrderStatus, UserRole } from "../../../../generated/prisma/client.js";

import { AppError } from "../../../shared/errors/app-error.js";

export interface OrderStatusActor {
    userId: string;
    role: UserRole;
}

export const validateOrderStatusPermission = (
    actor: OrderStatusActor,
    nextStatus: OrderStatus,
): void => {
    if (actor.role === UserRole.ADMIN) {
        return;
    }

    if (actor.role === UserRole.CUSTOMER && nextStatus === OrderStatus.CANCELLED) {
        return;
    }

    throw new AppError(
        "You are not authorized to perform this order status transition.",
        403,
        "ORDER_STATUS_PERMISSION_DENIED",
    );
};
