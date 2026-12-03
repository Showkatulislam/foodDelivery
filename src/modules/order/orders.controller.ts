import type { RequestHandler } from "express";

import { AppError } from "../../shared/errors/app-error.js";

import { sendResponse } from "../../shared/utils/send-response.js";

import type { createOrderDTO } from "./dto/create-order.dto.js";
import type { OrderListQueryDTO } from "./dto/create-order.dto.js";
import { catchAsync } from "../../middlewares/catch-async.js";
import { ordersService } from "./order.service.js";
import type { OrderStatus } from "../../../generated/prisma/enums.js";
import type { OrderStatusActor } from "./utils/order-status-permission.js";

export class OrdersController {
    public createOrder: RequestHandler = catchAsync(async (req, res): Promise<void> => {
        const userId = req.user?.sub;

        if (!userId) {
            throw new AppError("Authenticated user not found.", 401, "UNAUTHENTICATED");
        }

        const data = req.body as createOrderDTO;

        const order = await ordersService.createOrder(userId, data);

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Order created successfully.",
            data: order,
        });
    });

    public getOrderById: RequestHandler = catchAsync(async (req, res): Promise<void> => {
        const orderId = req.params.orderId;

        if (!orderId || Array.isArray(orderId)) {
            throw new AppError("Invalid order ID.", 400, "INVALID_ORDER_ID");
        }

        const userId = req.user?.sub;

        if (!userId) {
            throw new AppError("Authenticated user not found.", 401, "UNAUTHENTICATED");
        }

        const order = await ordersService.getOrderById(orderId, userId);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Order retrieved successfully.",
            data: order,
        });
    });

    public getOrderHistory: RequestHandler = catchAsync(async (req, res): Promise<void> => {
        const userId = req.user?.sub;

        if (!userId) {
            throw new AppError("Authenticated user not found.", 401, "UNAUTHENTICATED");
        }

        const query = req.query as unknown as OrderListQueryDTO;

        const result = await ordersService.getOrderHistory(userId, query);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Order history retrieved successfully.",
            data: result.orders,
            meta: result.pagination,
        });
    });

    public updateOrderStatus: RequestHandler = catchAsync(async (req, res): Promise<void> => {
        const orderId = req.params.orderId;
        if (!orderId || Array.isArray(orderId)) {
            throw new AppError("Invalid order ID.", 400, "INVALID_ORDER_ID");
        }

        const userId = req.user?.sub;
        const role = req.user?.role;

        if (!userId || !role) {
            throw new AppError("Authenticated user information not found.", 401, "UNAUTHENTICATED");
        }

        const { status, note } = req.body as {
            status: OrderStatus;
            note?: string;
        };

        const actor: OrderStatusActor = {
            userId,
            role,
        };

        const order = await ordersService.updateOrderStatus(orderId, status, actor, note);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Order status updated successfully.",
            data: order,
        });
    });
}

export const ordersController = new OrdersController();
