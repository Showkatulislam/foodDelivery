import type { z } from "zod";
import type { restaurantListQuerySchema } from "../validators/restaurant-list-query.schema.js";

export type RestaurantListQueryDTO = z.infer<typeof restaurantListQuerySchema>;
