import { Router } from "express";
import { restaurantController } from "./restaurant.module.js";
import { catchAsync } from "../../middlewares/catch-async.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validation.middleware.js";
import { updateRestaurantSchema } from "./validators/update-restaurant.schema.js";
import { updateRestaurantStatusSchema } from "./dto/update-restaurant-status.dto.js";
import { createRestaurantSchema } from "./validators/create-restaurant.schema.js";
import { restaurantListQuerySchema } from "./validators/restaurant-list-query.schema.js";

const restaurantRouter = Router();

// Public routes
restaurantRouter.get(
    "/",
    validate(restaurantListQuerySchema, "query"),
    catchAsync(restaurantController.getRestaurants.bind(restaurantController)),
);

restaurantRouter.get(
    "/:restaurantId",
    catchAsync(restaurantController.getRestaurantById.bind(restaurantController)),
);

// Protected routes
restaurantRouter.post(
    "/",
    authenticate,
    validate(createRestaurantSchema),
    catchAsync(restaurantController.createRestaurant.bind(restaurantController)),
);

restaurantRouter.patch(
    "/:restaurantId",
    authenticate,
    validate(updateRestaurantSchema),
    catchAsync(restaurantController.updateRestaurant.bind(restaurantController)),
);

restaurantRouter.patch(
    "/:restaurantId/status",
    authenticate,
    validate(updateRestaurantStatusSchema),
    catchAsync(restaurantController.updateRestaurantStatus.bind(restaurantController)),
);

export { restaurantRouter };
