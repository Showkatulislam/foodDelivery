import { z } from "zod";

export const updateRestaurantSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(2, "Restaurant name must be at least 2 characters")
            .max(120, "Restaurant name cannot exceed 120 characters")
            .optional(),

        description: z
            .string()
            .trim()
            .max(2000, "Description cannot exceed 2000 characters")
            .optional(),

        phone: z.string().trim().max(30, "Phone number cannot exceed 30 characters").optional(),

        address: z
            .string()
            .trim()
            .min(1, "Address cannot be empty")
            .max(1000, "Address cannot exceed 1000 characters")
            .optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided",
    });
