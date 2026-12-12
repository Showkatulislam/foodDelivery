import type {
    Address,
    MenuItem,
    OrderStatus,
    Prisma,
    Restaurant,
} from "../../../generated/prisma/client.js";

export interface CreateOrderRepositoryInput {
    orderNumber: string;
    userId: string;
    restaurantId: string;
    addressId: string;

    subtotal: string;
    deliveryFee: string;
    discountAmount: string;
    totalAmount: string;

    recipientName: string;
    recipientPhone: string;
    deliveryAddress: string;
    deliveryCity: string;
    deliveryPostalCode?: string;

    latitude?: string;
    longitude?: string;

    items: {
        menuItemId: string;
        itemName: string;
        unitPrice: string;
        quantity: number;
        subtotal: string;
    }[];
}

export interface UpdateOrderStatusRepositoryInput {
    orderId: string;
    status: OrderStatus;
    note?: string;
}
export interface OrderAuthorizationContext {
    id: string;
    userId: string;
    restaurantId: string;
}
export type OrderListItem = Prisma.OrderGetPayload<{
    include: {
        items: true;
    };
}>;

export type OrderWithDetails = Prisma.OrderGetPayload<{
    include: {
        items: true;
        statusHistory: true;
    };
}>;

export interface CreateOutboxEventRepositoryInput {
    aggregateType: string;
    aggregateId: string;
    eventType: string;
    payload: Prisma.InputJsonValue;
}

export interface IOrdersTransactionRepository {
    findOrderById(orderId: string): Promise<OrderWithDetails | null>;
    updateOrderStatus(data: UpdateOrderStatusRepositoryInput): Promise<OrderWithDetails>;
    findRestaurantById(restaurantId: string): Promise<Restaurant | null>;

    findMenuItemsByIds(restaurantId: string, menuItemIds: string[]): Promise<MenuItem[]>;

    findAddressByIdAndUserId(addressId: string, userId: string): Promise<Address | null>;

    createWithItemsAndHistory(data: CreateOrderRepositoryInput): Promise<OrderWithDetails>;
    hasActiveRestaurantMembership(userId: string, restaurantId: string): Promise<boolean>;

    hasAcceptedRiderAssignment(userId: string, orderId: string): Promise<boolean>;
    createOutboxEvent(data: CreateOutboxEventRepositoryInput): Promise<void>;
}

export interface IOrdersRepository {
    withTransaction<T>(
        callback: (transactionRepository: IOrdersTransactionRepository) => Promise<T>,
    ): Promise<T>;

    findOrderByIdAndUserId(orderId: string, userId: string): Promise<OrderWithDetails | null>;
    findOrdersByUserId(userId: string, skip: number, take: number): Promise<OrderListItem[]>;

    countOrdersByUserId(userId: string): Promise<number>;
    findOrderAuthorizationContext(orderId: string): Promise<OrderAuthorizationContext | null>;

    hasActiveRestaurantMembership(userId: string, restaurantId: string): Promise<boolean>;

    hasAcceptedRiderAssignment(userId: string, orderId: string): Promise<boolean>;
}
