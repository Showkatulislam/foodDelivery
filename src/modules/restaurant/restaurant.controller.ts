import type { Request, Response } from "express";
import type { RestaurantService } from "./restaurant.service.js";
import { sendResponse } from "../../shared/utils/send-response.js";
import type { RestaurantListQueryDTO } from "./dto/restaurant-list-query.dto.js";
import { AppError } from "../../shared/errors/app-error.js";

export class RestaurantController {
    constructor(private readonly restaurantService: RestaurantService) {}

    public async createRestaurant(req: Request, res: Response): Promise<void> {
        const restaurant = await this.restaurantService.createRestaurant(
            req.body,
            req.user?.sub as string,
        );

        sendResponse(res, {
            success: true,
            message: "Restarant created Successfully.",
            statusCode: 201,
            data: restaurant,
        });
    }
    public async getRestaurants(req: Request, res: Response): Promise<void> {
        const query = res.locals.validated as RestaurantListQueryDTO;
        const restaurants = await this.restaurantService.getRestaurants(query);

        sendResponse(res, {
            success: true,
            message: "Restaurants retrieved successfully",
            statusCode: 200,
            data: restaurants.restaurants,
            meta: restaurants.meta,
        });
    }

    public async getRestaurantById(req: Request, res: Response): Promise<void> {
        const { restaurantId } = req.params;

        if (typeof restaurantId !== "string") {
            throw new AppError("Invalid restaurant ID", 400, "INVALID_RESTAURANT_ID");
        }

        const restaurant = await this.restaurantService.getRestaurantById(restaurantId as string);

        sendResponse(res, {
            success: true,
            message: "Restaurant retrieved successfully",
            data: restaurant,
            statusCode: 200,
        });
    }

    public async updateRestaurant(req: Request, res: Response): Promise<void> {
        const restaurantId = req.params.restaurantId as string;

        const restaurant = await this.restaurantService.updateRestaurant(
            restaurantId,
            req.user?.sub as string,
            req.body,
        );

        sendResponse(res, {
            success: true,
            statusCode: 200,
            message: "Restaurant updated successfully.",
            data: restaurant,
        });
    }

    public async updateRestaurantStatus(req: Request, res: Response): Promise<void> {
        const restaurantId = req.params.restaurantId as string;

        const restaurant = await this.restaurantService.updateRestaurantStatus(
            restaurantId,
            req.user?.sub as string,
            req.body,
        );

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Restaurant status updated successfully.",
            data: restaurant,
        });
    }
}
