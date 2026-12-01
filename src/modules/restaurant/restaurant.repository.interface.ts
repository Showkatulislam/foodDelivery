import type { Restaurant, RestaurantMembership } from "../../../generated/prisma/client.js";
import type { CreateRestaurantDTO } from "./dto/create-restaurant.dto.js";
import type { RestaurantListQueryDTO } from "./dto/resttaurant-list-query.dto.js";
import type { updateRestaurantStatusDTO } from "./dto/update-restaurant-status.dto.js";
import type { updateResturantDTO } from "./dto/update-restaurant.js";

export interface RestaurantListResult {
    restaurants: Restaurant[];
    total: number;
}

export interface IRestaurantRepository {
    createWithOwner(
        data: CreateRestaurantDTO,
        slug: string,
        ownerId: string,
    ): Promise<Restaurant | null>;
    findById(id: string): Promise<Restaurant | null>;
    findBySlug(slug: string): Promise<Restaurant | null>;
    update(id: string, data: updateResturantDTO): Promise<Restaurant>;
    findAll(query: RestaurantListQueryDTO): Promise<RestaurantListResult>;
    updateStatus(id: string, data: updateRestaurantStatusDTO): Promise<Restaurant>;
    findActiveMembership(
        userId: string,
        restaurantId: string,
    ): Promise<RestaurantMembership | null>;
}
