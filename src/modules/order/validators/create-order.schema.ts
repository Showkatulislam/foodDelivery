import z from "zod";

export const createOrderSchema = z
    .object({
        restaurantId: z.string().uuid("Invalid restaurant ID."),
        addressId: z.string().uuid("Invalid delivery address ID."),
        items: z
            .array(
                z
                    .object({
                        menuItemId: z.string().uuid("Invalid menu item ID."),
                        quantity: z
                            .number()
                            .int("Quantity must be an integer.")
                            .min(1, "Quantity must be at least 1.")
                            .max(99, "Quantity cannot exceed 99."),
                    })
                    .strict(),
            )
            .min(1, "At least one menu item is required.")
            .max(50, "An order cannot contain more than 50 different items."),
    })
    .strict();

export const orderListQuerySchema = z
    .object({
        page: z
            .string()
            .default("1")
            .transform(Number)
            .pipe(z.number().int().min(1, "Page must be at least 1.")),

        limit: z
            .string()
            .default("10")
            .transform(Number)
            .pipe(
                z
                    .number()
                    .int()
                    .min(1, "Limit must be at least 1.")
                    .max(50, "Limit cannot exceed 50."),
            ),
    })
    .strict();

export const orderIdSchema = z
    .object({
        orderId: z.string().uuid("Invalid order ID."),
    })
    .strict();
import { OrderStatus } from "../../../../generated/prisma/client.js";

export const updateOrderStatusSchema = z.object({
    status: z.nativeEnum(OrderStatus),
    note: z.string().trim().max(500).optional(),
});
