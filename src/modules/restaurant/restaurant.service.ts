import type { Restaurant, RestaurantMembership } from "../../../generated/prisma/client.js";
import { AppError } from "../../shared/errors/app-error.js";
import type { CreateRestaurantDTO } from "./dto/create-restaurant.dto.js";
import type { RestaurantListQueryDTO } from "./dto/restaurant-list-query.dto.js";
import type { updateRestaurantStatusDTO } from "./dto/update-restaurant-status.dto.js";
import type { updateResturantDTO } from "./dto/update-restaurant.js";
import type { IRestaurantRepository } from "./restaurant.repository.interface.js";
import { generateSlug } from "./utils/slug.util.js";

export interface RestaurantListResponse {
    restaurants: Restaurant[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export class RestaurantService {
    constructor(private readonly restaurantRepository: IRestaurantRepository) {}

    private async generateUniqueSlug(name: string): Promise<string> {
        const baseSlug = generateSlug(name);
        if (!baseSlug) {
            throw new AppError(
                "Unable to generate restaurant slug",
                400,
                "INVALID_RESTAURANT_NAME",
            );
        }

        let slug = baseSlug;
        let counter = 1;

        while (await this.restaurantRepository.findBySlug(slug)) {
            counter++;
            slug = `${baseSlug}-${counter}`;
        }

        return slug;
    }

    private async getAuthorizeMembership(
        restaurantId: string,
        userId: string,
    ): Promise<RestaurantMembership> {
        const membership = await this.restaurantRepository.findActiveMembership(
            restaurantId,
            userId,
        );

        if (!membership) {
            throw new AppError(
                "You are not an active member of this restaurant.",
                403,
                "RESTAURANT_ACCESS_DENIED",
            );
        }

        if (membership.role !== "OWNER" && membership.role !== "MANAGER") {
            throw new AppError(
                "You do not have permission to manage this restaurant",
                403,
                "RESTAURANT_PERMISSION_DENIDED",
            );
        }
        return membership;
    }

    public async createRestaurant(
        data: CreateRestaurantDTO,
        ownerId: string,
    ): Promise<Restaurant | null> {
        const slug = await this.generateUniqueSlug(data.name);

        return await this.restaurantRepository.createWithOwner(data, slug, ownerId);
    }

    public async updateRestaurant(
        restaurantId: string,
        userId: string,
        data: updateResturantDTO,
    ): Promise<Restaurant> {
        await this.getAuthorizeMembership(restaurantId, userId);
        const restaurant = await this.restaurantRepository.findById(restaurantId);

        if (!restaurant) {
            throw new AppError("Restaurant not found.", 404, "RESTAURANT_NOT_FOUND");
        }
        return await this.restaurantRepository.update(restaurantId, data);
    }

    public async updateRestaurantStatus(
        restaurantId: string,
        userId: string,
        data: updateRestaurantStatusDTO,
    ): Promise<Restaurant> {
        await this.getAuthorizeMembership(restaurantId, userId);
        const restaurant = await this.restaurantRepository.findById(restaurantId);

        if (!restaurant) {
            throw new AppError("Restaurant not found.", 404, "RESTAURANT_NOT_FOUND");
        }
        if (restaurant.isActive === data.isActive) {
            throw new AppError(
                `Restaurant is already ${data.isActive ? "active" : "inactive"}`,
                409,
                "RESTAURANT_STATUS_UNCHANGED.",
            );
        }

        return await this.restaurantRepository.updateStatus(restaurantId, data);
    }

    public async getRestaurants(query: RestaurantListQueryDTO): Promise<RestaurantListResponse> {
        const { restaurants, total } = await this.restaurantRepository.findAll(query);

        return {
            restaurants,
            meta: {
                page: query.page,
                limit: query.limit,
                total,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    public async getRestaurantById(restaurantId: string): Promise<Restaurant> {
        const restaurant = await this.restaurantRepository.findById(restaurantId);

        if (!restaurant || !restaurant.isActive) {
            throw new AppError("Restaurant not found", 404, "RESTAURANT_NOT_FOUND");
        }
        return restaurant;
    }
}
