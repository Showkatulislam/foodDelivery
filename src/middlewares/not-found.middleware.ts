import type { Request, Response, NextFunction } from "express";
import { AppError } from "../shared/errors/app-error.js";

export const notFound = (req: Request, _res: Response, next: NextFunction): void => {
    next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404, "ROUTE_NOT_FOUND"));
};
