import { randomUUID } from "node:crypto";
import {
    type OrderStatus,
    Prisma,
    type Address,
    type MenuItem,
} from "../../../generated/prisma/client.js";

import { AppError } from "../../shared/errors/app-error.js";
import type { PaginationMeta } from "../../shared/types/pagination.type.js";

import type {
    createOrderDTO,
    createOrderItemDTO,
    OrderListQueryDTO,
} from "./dto/create-order.dto.js";

import type {
    IOrdersRepository,
    IOrdersTransactionRepository,
    OrderListItem,
    OrderWithDetails,
} from "./order.repository.interface.js";

import { ordersRepository } from "./orders.repository.js";
import { validateOrderStatusTransition } from "./utils/order-status-transition.js";
import type { OrderStatusActor } from "./utils/order-status-permission.js";

interface OrdersServiceConfig {
    deliveryFee: string;
}

interface CalculateOrderItemsResult {
    items: {
        menuItemId: string;
        itemName: string;
        unitPrice: string;
        quantity: number;
        subtotal: string;
    }[];
    subtotal: string;
}

export interface OrderHistoryResult {
    orders: OrderListItem[];
    pagination: PaginationMeta;
}

export class OrdersService {
    constructor(
        private readonly ordersRepository: IOrdersRepository,
        private readonly config: OrdersServiceConfig,
    ) {}

    private async validateOrderResourcePermission(
        repository: IOrdersTransactionRepository,
        actor: OrderStatusActor,
        order: OrderWithDetails,
        nextStatus: OrderStatus,
    ): Promise<void> {
        // Admin can manage all orders.
        if (actor.role === "ADMIN") {
            return;
        }

        // Customers can only cancel their own orders.
        if (nextStatus === "CANCELLED") {
            if (actor.role === "CUSTOMER" && order.userId === actor.userId) {
                return;
            }

            throw new AppError(
                "You are not authorized to cancel this order.",
                403,
                "ORDER_STATUS_PERMISSION_DENIED",
            );
        }

        // Restaurant staff can manage restaurant preparation statuses.
        const restaurantStatuses: OrderStatus[] = ["CONFIRMED", "PREPARING", "READY_FOR_PICKUP"];

        if (restaurantStatuses.includes(nextStatus)) {
            const hasMembership = await repository.hasActiveRestaurantMembership(
                actor.userId,
                order.restaurantId,
            );

            if (!hasMembership) {
                throw new AppError(
                    "You do not have active membership in this restaurant.",
                    403,
                    "RESTAURANT_MEMBERSHIP_REQUIRED",
                );
            }

            return;
        }

        // Assigned riders can manage delivery statuses.
        const riderStatuses: OrderStatus[] = ["OUT_FOR_DELIVERY", "DELIVERED"];

        if (riderStatuses.includes(nextStatus)) {
            const hasAssignment = await repository.hasAcceptedRiderAssignment(
                actor.userId,
                order.id,
            );

            if (!hasAssignment) {
                throw new AppError(
                    "You are not assigned to this delivery.",
                    403,
                    "RIDER_ASSIGNMENT_REQUIRED",
                );
            }

            return;
        }

        throw new AppError(
            "You are not authorized to perform this order status transition.",
            403,
            "ORDER_STATUS_PERMISSION_DENIED",
        );
    }

    public calculateOrderItems(
        menuItems: MenuItem[],
        requestedItems: createOrderItemDTO[],
    ): CalculateOrderItemsResult {
        const menuItemMap = new Map(menuItems.map((menuItem) => [menuItem.id, menuItem]));

        let subtotal = new Prisma.Decimal(0);

        const items = requestedItems.map((requestedItem) => {
            const menuItem = menuItemMap.get(requestedItem.menuItemId);

            if (!menuItem) {
                throw new AppError("Menu item not found.", 400, "INVALID_MENU_ITEM");
            }

            const unitPrice = new Prisma.Decimal(menuItem.price.toString());

            const itemSubtotal = unitPrice.mul(requestedItem.quantity);

            subtotal = subtotal.plus(itemSubtotal);

            return {
                menuItemId: menuItem.id,
                itemName: menuItem.name,
                unitPrice: unitPrice.toFixed(2),
                quantity: requestedItem.quantity,
                subtotal: itemSubtotal.toFixed(2),
            };
        });

        return {
            items,
            subtotal: subtotal.toFixed(2),
        };
    }

    public async validateRestaurant(
        repository: IOrdersTransactionRepository,
        restaurantId: string,
    ): Promise<void> {
        const restaurant = await repository.findRestaurantById(restaurantId);

        if (!restaurant) {
            throw new AppError("Restaurant not found.", 404, "RESTAURANT_NOT_FOUND");
        }

        if (!restaurant.isActive) {
            throw new AppError(
                "Restaurant is currently unavailable.",
                400,
                "RESTAURANT_UNAVAILABLE",
            );
        }
    }

    public async validateMenuItems(
        repository: IOrdersTransactionRepository,
        restaurantId: string,
        requestedItems: createOrderItemDTO[],
    ): Promise<MenuItem[]> {
        const menuItemIds = requestedItems.map((item) => item.menuItemId);

        const uniqueMenuItemIds = new Set(menuItemIds);

        if (uniqueMenuItemIds.size !== menuItemIds.length) {
            throw new AppError(
                "Duplicate menu items are not allowed.",
                400,
                "DUPLICATE_MENU_ITEMS",
            );
        }

        const menuItems = await repository.findMenuItemsByIds(restaurantId, menuItemIds);

        if (menuItems.length !== uniqueMenuItemIds.size) {
            throw new AppError(
                "One or more menu items do not exist or do not belong to this restaurant.",
                400,
                "INVALID_MENU_ITEMS",
            );
        }

        const unavailableItems = menuItems.filter((item) => !item.isAvailable);

        if (unavailableItems.length > 0) {
            throw new AppError(
                "One or more menu items are currently unavailable.",
                400,
                "MENU_ITEMS_UNAVAILABLE",
            );
        }

        return menuItems;
    }

    public async validateDeliveryAddress(
        repository: IOrdersTransactionRepository,
        addressId: string,
        userId: string,
    ): Promise<Address> {
        const address = await repository.findAddressByIdAndUserId(addressId, userId);

        if (!address) {
            throw new AppError("Delivery address not found.", 404, "DELIVERY_ADDRESS_NOT_FOUND");
        }

        return address;
    }

    public async createOrder(userId: string, data: createOrderDTO): Promise<OrderWithDetails> {
        return this.ordersRepository.withTransaction(async (repository) => {
            await this.validateRestaurant(repository, data.restaurantId);

            const menuItems = await this.validateMenuItems(
                repository,
                data.restaurantId,
                data.items,
            );

            const address = await this.validateDeliveryAddress(repository, data.addressId, userId);

            const calculatedItems = this.calculateOrderItems(menuItems, data.items);

            const deliveryFee = new Prisma.Decimal(this.config.deliveryFee);

            const subtotal = new Prisma.Decimal(calculatedItems.subtotal);

            const discountAmount = new Prisma.Decimal(0);

            const totalAmount = subtotal.plus(deliveryFee).minus(discountAmount);

            const orderNumber = `ORD-${randomUUID()}`;

            const order = await repository.createWithItemsAndHistory({
                orderNumber,
                userId,
                restaurantId: data.restaurantId,
                addressId: address.id,

                subtotal: subtotal.toFixed(2),
                deliveryFee: deliveryFee.toFixed(2),
                discountAmount: discountAmount.toFixed(2),
                totalAmount: totalAmount.toFixed(2),

                recipientName: address.recipientName,
                recipientPhone: address.phone,
                deliveryAddress: address.addressLine,
                deliveryCity: address.city,

                ...(address.postalCode !== null && {
                    deliveryPostalCode: address.postalCode,
                }),

                ...(address.latitude !== null && {
                    latitude: address.latitude.toString(),
                }),

                ...(address.longitude !== null && {
                    longitude: address.longitude.toString(),
                }),

                items: calculatedItems.items,
            });

            await repository.createOutboxEvent({
                aggregateType: "Order",
                aggregateId: order.id,
                eventType: "OrderPlaced",
                payload: {
                    eventId: randomUUID(),
                    eventType: "OrderPlaced",
                    occurredAt: new Date().toISOString(),
                    payload: {
                        orderId: order.id,
                        customerId: order.userId,
                        restaurantId: order.restaurantId,
                        totalAmount: order.totalAmount.toString(),
                    },
                },
            });

            return order;
        });
    }

    public async getOrderById(orderId: string, userId: string): Promise<OrderWithDetails> {
        const order = await this.ordersRepository.findOrderByIdAndUserId(orderId, userId);

        if (!order) {
            throw new AppError("Order not found.", 404, "ORDER_NOT_FOUND");
        }

        return order;
    }

    public async getOrderHistory(
        userId: string,
        query: OrderListQueryDTO,
    ): Promise<OrderHistoryResult> {
        const { page, limit } = query;

        const skip = (page - 1) * limit;

        const [orders, total] = await Promise.all([
            this.ordersRepository.findOrdersByUserId(userId, skip, limit),
            this.ordersRepository.countOrdersByUserId(userId),
        ]);

        const totalPages = Math.ceil(total / limit);

        return {
            orders,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNextPage: page < totalPages,
                hasPreviousPage: page > 1,
            },
        };
    }

    public async updateOrderStatus(
        orderId: string,
        nextStatus: OrderStatus,
        actor: OrderStatusActor,
        note?: string,
    ): Promise<OrderWithDetails> {
        return this.ordersRepository.withTransaction(async (repository) => {
            const order = await repository.findOrderById(orderId);
            if (!order) {
                throw new AppError("Order not found.", 404, "ORDER_NOT_FOUND");
            }
            validateOrderStatusTransition(order.status, nextStatus);

            await this.validateOrderResourcePermission(repository, actor, order, nextStatus);

            return repository.updateOrderStatus({
                orderId,
                status: nextStatus,
                ...(note !== undefined && { note }),
            });
        });
    }
}

export const ordersService = new OrdersService(ordersRepository, {
    deliveryFee: "60.00",
});
