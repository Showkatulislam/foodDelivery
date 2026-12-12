import type { Address, MenuItem, Prisma, Restaurant } from "../../../generated/prisma/client.js";
import { Prisma as PrismaNamespace } from "../../../generated/prisma/client.js";
import { prisma } from "../../infrastructure/database/prisma.js";
import { withTransactionRetry } from "../../shared/utils/with-transaction-retry.js";
import type {
    CreateOrderRepositoryInput,
    CreateOutboxEventRepositoryInput,
    IOrdersRepository,
    IOrdersTransactionRepository,
    OrderAuthorizationContext,
    OrderListItem,
    OrderWithDetails,
    UpdateOrderStatusRepositoryInput,
} from "./order.repository.interface.js";

class OrdersTransactionRepository implements IOrdersTransactionRepository {
    constructor(private readonly tx: Prisma.TransactionClient) {}

    public async findOrderById(orderId: string): Promise<OrderWithDetails | null> {
        return this.tx.order.findUnique({
            where: {
                id: orderId,
            },
            include: {
                items: true,
                statusHistory: {
                    orderBy: {
                        createdAt: "asc",
                    },
                },
            },
        });
    }

    public async updateOrderStatus(
        data: UpdateOrderStatusRepositoryInput,
    ): Promise<OrderWithDetails> {
        const order = await this.tx.order.update({
            where: {
                id: data.orderId,
            },
            data: {
                status: data.status,
                statusHistory: {
                    create: {
                        status: data.status,
                        ...(data.note !== undefined && {
                            note: data.note,
                        }),
                    },
                },
            },
            include: {
                items: true,
                statusHistory: {
                    orderBy: {
                        createdAt: "asc",
                    },
                },
            },
        });
        return order;
    }

    public async findRestaurantById(restaurantId: string): Promise<Restaurant | null> {
        return this.tx.restaurant.findUnique({
            where: { id: restaurantId },
        });
    }

    public async findMenuItemsByIds(
        restaurantId: string,
        menuItemIds: string[],
    ): Promise<MenuItem[]> {
        return this.tx.menuItem.findMany({
            where: {
                restaurantId,
                id: { in: menuItemIds },
            },
        });
    }

    public async findAddressByIdAndUserId(
        addressId: string,
        userId: string,
    ): Promise<Address | null> {
        return this.tx.address.findFirst({
            where: {
                id: addressId,
                userId,
            },
        });
    }

    public async createWithItemsAndHistory(
        data: CreateOrderRepositoryInput,
    ): Promise<OrderWithDetails> {
        return this.tx.order.create({
            data: {
                orderNumber: data.orderNumber,
                userId: data.userId,
                restaurantId: data.restaurantId,
                addressId: data.addressId,

                status: "PENDING",

                subtotal: data.subtotal,
                deliveryFee: data.deliveryFee,
                discountAmount: data.discountAmount,
                totalAmount: data.totalAmount,

                recipientName: data.recipientName,
                recipientPhone: data.recipientPhone,
                deliveryAddress: data.deliveryAddress,
                deliveryCity: data.deliveryCity,

                ...(data.deliveryPostalCode !== undefined && {
                    deliveryPostalCode: data.deliveryPostalCode,
                }),

                ...(data.latitude !== undefined && {
                    latitude: data.latitude,
                }),

                ...(data.longitude !== undefined && {
                    longitude: data.longitude,
                }),

                items: {
                    create: data.items.map((item) => ({
                        menuItemId: item.menuItemId,
                        itemName: item.itemName,
                        unitPrice: item.unitPrice,
                        quantity: item.quantity,
                        subtotal: item.subtotal,
                    })),
                },

                statusHistory: {
                    create: {
                        status: "PENDING",
                        note: "Order created.",
                    },
                },
            },
            include: {
                items: true,
                statusHistory: {
                    orderBy: {
                        createdAt: "asc",
                    },
                },
            },
        });
    }

    public async hasActiveRestaurantMembership(
        userId: string,
        restaurantId: string,
    ): Promise<boolean> {
        const membership = await this.tx.restaurantMembership.findFirst({
            where: {
                userId,
                restaurantId,
                status: "ACTIVE",
            },
            select: {
                id: true,
            },
        });
        return membership !== null;
    }
    public async hasAcceptedRiderAssignment(userId: string, orderId: string): Promise<boolean> {
        const assignment = await this.tx.deliveryAssignment.findFirst({
            where: {
                status: "ACCEPTED",
                rider: {
                    is: {
                        userId,
                    },
                },
                delivery: {
                    is: {
                        orderId,
                    },
                },
            },
            select: {
                id: true,
            },
        });
        return assignment !== null;
    }
    public async createOutboxEvent(data: CreateOutboxEventRepositoryInput): Promise<void> {
        await this.tx.outboxEvent.create({
            data: {
                aggregateType: data.aggregateType,
                aggregateId: data.aggregateId,
                eventType: data.eventType,
                payload: data.payload,
            },
        });
    }
}

export class OrdersRepository implements IOrdersRepository {
    public async withTransaction<T>(
        callback: (transactionRepository: IOrdersTransactionRepository) => Promise<T>,
    ): Promise<T> {
        return withTransactionRetry(() =>
            prisma.$transaction(
                async (tx) => {
                    const transactionRepository = new OrdersTransactionRepository(tx);

                    return callback(transactionRepository);
                },
                {
                    isolationLevel: PrismaNamespace.TransactionIsolationLevel.Serializable,
                },
            ),
        );
    }

    public async findOrderByIdAndUserId(
        orderId: string,
        userId: string,
    ): Promise<OrderWithDetails | null> {
        return prisma.order.findFirst({
            where: {
                id: orderId,
                userId,
            },
            include: {
                items: true,
                statusHistory: {
                    orderBy: {
                        createdAt: "asc",
                    },
                },
            },
        });
    }
    public async findOrdersByUserId(
        userId: string,
        skip: number,
        take: number,
    ): Promise<OrderListItem[]> {
        return prisma.order.findMany({
            where: {
                userId,
            },
            include: {
                items: true,
            },
            orderBy: {
                createdAt: "desc",
            },
            skip,
            take,
        });
    }

    public async countOrdersByUserId(userId: string): Promise<number> {
        return prisma.order.count({
            where: {
                userId,
            },
        });
    }

    public async findOrderAuthorizationContext(
        orderId: string,
    ): Promise<OrderAuthorizationContext | null> {
        return prisma.order.findUnique({
            where: {
                id: orderId,
            },
            select: {
                id: true,
                userId: true,
                restaurantId: true,
            },
        });
    }
    public async hasActiveRestaurantMembership(
        userId: string,
        restaurantId: string,
    ): Promise<boolean> {
        const membership = await prisma.restaurantMembership.findFirst({
            where: {
                userId,
                restaurantId,
                status: "ACTIVE",
            },
            select: {
                id: true,
            },
        });
        return membership !== null;
    }

    public async hasAcceptedRiderAssignment(userId: string, orderId: string): Promise<boolean> {
        const assignment = await prisma.deliveryAssignment.findFirst({
            where: {
                status: "ACCEPTED",
                rider: {
                    is: {
                        userId,
                    },
                },
                delivery: {
                    is: {
                        orderId,
                    },
                },
            },
            select: {
                id: true,
            },
        });
        return assignment !== null;
    }
}

export const ordersRepository: IOrdersRepository = new OrdersRepository();
