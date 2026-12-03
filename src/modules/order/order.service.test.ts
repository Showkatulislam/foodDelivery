import { describe, it, expect, vi, beforeEach } from "vitest";
import {
    type MenuItem,
    type Restaurant,
    type Address,
    Prisma,
} from "../../../generated/prisma/client.js";
import type {
    IOrdersRepository,
    IOrdersTransactionRepository,
    OrderWithDetails,
} from "./order.repository.interface.js";
import { ordersService, OrdersService } from "./order.service.js";

describe("OrdersService", () => {
    const ordersRepository = {} as IOrdersRepository;

    const ordersService = new OrdersService(ordersRepository, {
        deliveryFee: "60.00",
    });

    describe("validateRestaurant", () => {
        it("should allow an active restaurant", async () => {
            const restaurant = {
                isActive: true,
            } as Restaurant;

            const repository = {
                findRestaurantById: vi.fn().mockResolvedValue(restaurant),
            } as unknown as IOrdersTransactionRepository;

            await expect(
                ordersService.validateRestaurant(repository, "restaurant-id"),
            ).resolves.toBeUndefined();

            expect(repository.findRestaurantById).toHaveBeenCalledWith("restaurant-id");
        });

        it("should throw when the restaurant does not exist", async () => {
            const repository = {
                findRestaurantById: vi.fn().mockResolvedValue(null),
            } as unknown as IOrdersTransactionRepository;

            await expect(
                ordersService.validateRestaurant(repository, "restaurant-id"),
            ).rejects.toMatchObject({
                statusCode: 404,
                errorCode: "RESTAURANT_NOT_FOUND",
            });
        });

        it("should reject an inactive restaurant", async () => {
            const restaurant = {
                isActive: false,
            } as Restaurant;

            const repository = {
                findRestaurantById: vi.fn().mockResolvedValue(restaurant),
            } as unknown as IOrdersTransactionRepository;

            await expect(
                ordersService.validateRestaurant(repository, "restaurant-id"),
            ).rejects.toMatchObject({
                statusCode: 400,
                errorCode: "RESTAURANT_UNAVAILABLE",
            });
        });
    });
});

describe("validateMenuItems", () => {
    const repository = {
        findMenuItemsByIds: vi.fn(),
    } as unknown as IOrdersTransactionRepository;

    it("should return available menu items", async () => {
        const menuItems = [
            {
                id: "menu-1",
                restaurantId: "restaurant-1",
                name: "Burger",
                price: "250.00",
                isAvailable: true,
            },
        ];

        vi.mocked(repository.findMenuItemsByIds).mockResolvedValue(menuItems as never);

        await expect(
            ordersService.validateMenuItems(repository, "restaurant-1", [
                { menuItemId: "menu-1", quantity: 2 },
            ]),
        ).resolves.toEqual(menuItems);

        expect(repository.findMenuItemsByIds).toHaveBeenCalledWith("restaurant-1", ["menu-1"]);
    });

    it("should reject duplicate menu item IDs", async () => {
        await expect(
            ordersService.validateMenuItems(repository, "restaurant-1", [
                { menuItemId: "menu-1", quantity: 1 },
                { menuItemId: "menu-1", quantity: 2 },
            ]),
        ).rejects.toMatchObject({
            statusCode: 400,
            errorCode: "DUPLICATE_MENU_ITEMS",
        });

        expect(repository.findMenuItemsByIds).not.toHaveBeenCalled();
    });

    it("should reject missing or foreign restaurant menu items", async () => {
        vi.mocked(repository.findMenuItemsByIds).mockResolvedValue([]);

        await expect(
            ordersService.validateMenuItems(repository, "restaurant-1", [
                { menuItemId: "menu-1", quantity: 1 },
            ]),
        ).rejects.toMatchObject({
            statusCode: 400,
            errorCode: "INVALID_MENU_ITEMS",
        });
    });

    it("should reject unavailable menu items", async () => {
        vi.mocked(repository.findMenuItemsByIds).mockResolvedValue([
            {
                id: "menu-1",
                isAvailable: false,
            } as never,
        ]);

        await expect(
            ordersService.validateMenuItems(repository, "restaurant-1", [
                { menuItemId: "menu-1", quantity: 1 },
            ]),
        ).rejects.toMatchObject({
            statusCode: 400,
            errorCode: "MENU_ITEMS_UNAVAILABLE",
        });
    });
});

describe("validateDeliveryAddress", () => {
    const repository = {
        findAddressByIdAndUserId: vi.fn(),
    } as unknown as IOrdersTransactionRepository;

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("should return the address when it belongs to the user", async () => {
        const address = {
            id: "address-1",
            userId: "user-1",
            recipientName: "John Doe",
            phone: "01700000000",
            addressLine: "123 Main Street",
            city: "Dhaka",
            postalCode: null,
            latitude: null,
            longitude: null,
        };

        vi.mocked(repository.findAddressByIdAndUserId).mockResolvedValue(address as never);

        await expect(
            ordersService.validateDeliveryAddress(repository, "address-1", "user-1"),
        ).resolves.toEqual(address);

        expect(repository.findAddressByIdAndUserId).toHaveBeenCalledWith("address-1", "user-1");
    });

    it("should reject when the address does not belong to the user", async () => {
        vi.mocked(repository.findAddressByIdAndUserId).mockResolvedValue(null);

        await expect(
            ordersService.validateDeliveryAddress(repository, "address-1", "user-1"),
        ).rejects.toMatchObject({
            statusCode: 404,
            errorCode: "DELIVERY_ADDRESS_NOT_FOUND",
        });
    });
});

describe("calculateOrderItems", () => {
    it("should calculate item subtotals accurately using Decimal", () => {
        const menuItems = [
            {
                id: "menu-1",
                name: "Test Item",
                price: new Prisma.Decimal("0.10"),
            },
        ];

        const requestedItems = [
            {
                menuItemId: "menu-1",
                quantity: 3,
            },
        ];

        const result = ordersService.calculateOrderItems(menuItems as never, requestedItems);

        expect(result.items).toHaveLength(1);

        expect(result.items[0]).toMatchObject({
            menuItemId: "menu-1",
            itemName: "Test Item",
            unitPrice: "0.10",
            quantity: 3,
            subtotal: "0.30",
        });

        expect(result.subtotal).toBe("0.30");
    });
});

describe("createOrder", () => {
    it("should create an order successfully inside a transaction", async () => {
        const restaurant = {
            id: "restaurant-1",
            isActive: true,
        } as Restaurant;

        const menuItems = [
            {
                id: "menu-1",
                restaurantId: "restaurant-1",
                name: "Burger",
                price: "250.00",
                isAvailable: true,
            } as unknown as MenuItem,
        ];

        const address = {
            id: "address-1",
            userId: "user-1",
            recipientName: "John Doe",
            phone: "01700000000",
            addressLine: "123 Main Street",
            city: "Dhaka",
            postalCode: null,
            latitude: null,
            longitude: null,
        } as unknown as Address;

        const createdOrder = {
            id: "order-1",
            orderNumber: "ORD-test",
            userId: "user-1",
            restaurantId: "restaurant-1",
            status: "PENDING",
            subtotal: "500.00",
            deliveryFee: "60.00",
            discountAmount: "0.00",
            totalAmount: "560.00",
            items: [],
            statusHistory: [],
        } as unknown as OrderWithDetails;

        const transactionRepository = {
            findRestaurantById: vi.fn().mockResolvedValue(restaurant),
            findMenuItemsByIds: vi.fn().mockResolvedValue(menuItems),
            findAddressByIdAndUserId: vi.fn().mockResolvedValue(address),
            createWithItemsAndHistory: vi.fn().mockResolvedValue(createdOrder),
        } as unknown as IOrdersTransactionRepository;

        const repository = {
            withTransaction: vi.fn(
                async <T>(
                    callback: (transaction: IOrdersTransactionRepository) => Promise<T>,
                ): Promise<T> => callback(transactionRepository),
            ),
        } as unknown as IOrdersRepository;

        const service = new OrdersService(repository, {
            deliveryFee: "60.00",
        });

        const result = await service.createOrder("user-1", {
            restaurantId: "restaurant-1",
            addressId: "address-1",
            items: [
                {
                    menuItemId: "menu-1",
                    quantity: 2,
                },
            ],
        });

        expect(result).toEqual(createdOrder);

        expect(repository.withTransaction).toHaveBeenCalledTimes(1);

        expect(transactionRepository.findRestaurantById).toHaveBeenCalledWith("restaurant-1");

        expect(transactionRepository.findMenuItemsByIds).toHaveBeenCalledWith("restaurant-1", [
            "menu-1",
        ]);

        expect(transactionRepository.findAddressByIdAndUserId).toHaveBeenCalledWith(
            "address-1",
            "user-1",
        );

        expect(transactionRepository.createWithItemsAndHistory).toHaveBeenCalledTimes(1);

        const createOrderInput = vi.mocked(transactionRepository.createWithItemsAndHistory).mock
            .calls[0]?.[0];

        expect(createOrderInput).toMatchObject({
            userId: "user-1",
            restaurantId: "restaurant-1",
            addressId: "address-1",
            subtotal: "500",
            deliveryFee: "60",
            discountAmount: "0",
            totalAmount: "560",
            recipientName: "John Doe",
            recipientPhone: "01700000000",
            deliveryAddress: "123 Main Street",
            deliveryCity: "Dhaka",
            items: [
                {
                    menuItemId: "menu-1",
                    itemName: "Burger",
                    unitPrice: "250",
                    quantity: 2,
                    subtotal: "500",
                },
            ],
        });
    });
});
