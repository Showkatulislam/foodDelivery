import type z from "zod";
import type { updateRestaurantSchema } from "../validators/update-restaurant.schema.js";

export type updateResturantDTO = z.infer<typeof updateRestaurantSchema>;
