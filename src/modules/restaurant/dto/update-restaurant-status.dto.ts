import z from "zod";

export const updateRestaurantStatusSchema = z
    .object({
        isActive: z.boolean(),
    })
    .strict();

export type updateRestaurantStatusDTO = z.infer<typeof updateRestaurantStatusSchema>;
