import { RestaurantRole } from "../../../generated/prisma/enums.js";
import { authorizeRestaurant } from "../../middlewares/authorize-restaurant.middleware.js";
import { RestaurantController } from "./restaurant.controller.js";
import { RestaurantRepository } from "./restaurant.repository.js";
import { RestaurantService } from "./restaurant.service.js";

const restaurantRepository = new RestaurantRepository();

const restaurantService = new RestaurantService(restaurantRepository);

export const restaurantController = new RestaurantController(restaurantService);

export const restaurantAuthorization = {
    owner: authorizeRestaurant(restaurantRepository, RestaurantRole.OWNER),
    ownerOrManager: authorizeRestaurant(
        restaurantRepository,
        RestaurantRole.OWNER,
        RestaurantRole.MANAGER,
    ),
};
