import type { Request, Response, NextFunction } from "express";
import { AppError } from "../shared/errors/app-error.js";
import type { IDeliveryAssignmentRepository } from "../modules/delivery/delivery-assignment/delivery-assignment.repository.interface.js";

export const authorizeRiderDelivery = (
    deliveryAssignmentRepository: IDeliveryAssignmentRepository,
) => {
    return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
        try {
            if (!req.rider) {
                return next(
                    new AppError("Rider authorization is required.", 403, "RIDER_ACCESS_DENIED"),
                );
            }

            const deliveryId = req.params.deliveryId;

            if (typeof deliveryId !== "string" || !deliveryId.trim()) {
                return next(new AppError("Delivery ID is required.", 400, "DELIVERY_ID_REQUIRED"));
            }

            if (!deliveryId) {
                return next(new AppError("Delivery ID is required.", 400, "DELIVERY_ID_REQUIRED"));
            }

            const assignment = await deliveryAssignmentRepository.findActiveAssignment(
                req.rider.id,
                deliveryId,
            );

            if (!assignment) {
                return next(
                    new AppError(
                        "You are not assigned to this delivery.",
                        403,
                        "DELIVERY_ACCESS_DENIED",
                    ),
                );
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};
