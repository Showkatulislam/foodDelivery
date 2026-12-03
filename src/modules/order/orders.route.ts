import { Router } from "express";

import { ordersController } from "./orders.controller.js";

import {
    createOrderSchema,
    orderIdSchema,
    orderListQuerySchema,
    updateOrderStatusSchema,
} from "./validators/create-order.schema.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validation.middleware.js";

const router = Router();

router.use(authenticate);

router.get("/", validate(orderListQuerySchema, "query"), ordersController.getOrderHistory);

router.post("/", validate(createOrderSchema, "body"), ordersController.createOrder);

router.get("/:orderId", validate(orderIdSchema, "params"), ordersController.getOrderById);

router.patch(
    "/:orderId/status",
    validate(orderIdSchema, "params"),
    validate(updateOrderStatusSchema, "body"),
    ordersController.updateOrderStatus,
);

export default router;
