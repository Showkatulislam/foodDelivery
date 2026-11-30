import type { NextFunction, Request, Response } from "express";
import type { IRiderRepository } from "../modules/delivery/rider/rider.repository.interface.js";
import { AppError } from "../shared/errors/app-error.js";

export const authorizeRider = (riderRepository: IRiderRepository) => {
    return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
        try {
            if (!req.user) {
                return next(
                    new AppError("Authentication is required.", 401, "AUTHENTICATION_REQUIRED"),
                );
            }

            const rider = await riderRepository.findByUserId(req.user.sub);

            if (!rider || !rider.isActive || rider.status === "SUSPENDED") {
                return next(
                    new AppError("Rider access is not permitted", 403, "RIDER_ACCESS_DENIED"),
                );
            }

            req.rider = {
                id: rider.id,
                status: rider.status,
            };

            next();
        } catch (error) {
            next(error);
        }
    };
};
