import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorizeRiderDeliveryMiddleware, authorizeRiderMiddleware } from "./delivery.module.js";

const router = Router();

router.patch(
    "/:deliveryId/pickup",
    authenticate,
    authorizeRiderMiddleware,
    authorizeRiderDeliveryMiddleware,
);
