import type {
    IRestaurantRepository,
    RestaurantListResult,
} from "./restaurant.repository.interface.js";
import type { CreateRestaurantDTO } from "./dto/create-restaurant.dto.js";
import type { Restaurant, RestaurantMembership } from "../../../generated/prisma/client.js";
import { prisma } from "../../infrastructure/database/prisma.js";
import type { updateResturantDTO } from "./dto/update-restaurant.js";
import type { RestaurantListQueryDTO } from "./dto/resttaurant-list-query.dto.js";
import type { updateRestaurantStatusDTO } from "./dto/update-restaurant-status.dto.js";

export class RestaurantRepository implements IRestaurantRepository {
    public async createWithOwner(
        data: CreateRestaurantDTO,
        slug: string,
        ownerId: string,
    ): Promise<Restaurant | null> {
        return await prisma.restaurant.create({
            data: {
                name: data.name,
                slug,
                address: data.address,

                ...(data.description !== undefined && {
                    description: data.description,
                }),

                ...(data.phone !== undefined && {
                    phone: data.phone,
                }),
                memberships: {
                    create: {
                        userId: ownerId,
                        role: "OWNER",
                        status: "ACTIVE",
                    },
                },
            },
        });
    }

    public async findById(id: string): Promise<Restaurant | null> {
        return await prisma.restaurant.findUnique({
            where: { id },
        });
    }

    public async findBySlug(slug: string): Promise<Restaurant | null> {
        return await prisma.restaurant.findUnique({
            where: { slug },
        });
    }

    public async update(id: string, data: updateResturantDTO): Promise<Restaurant> {
        return await prisma.restaurant.update({
            where: { id },
            data: {
                ...(data.name !== undefined && {
                    name: data.name,
                }),
                ...(data.description !== undefined && {
                    description: data.description,
                }),
                ...(data.phone !== undefined && {
                    phone: data.phone,
                }),
                ...(data.address !== undefined && {
                    address: data.address,
                }),
            },
        });
    }

    public async findAll(query: RestaurantListQueryDTO): Promise<RestaurantListResult> {
        const { page, limit, search } = query;

        const where = {
            isActive: true,
            ...(search && {
                contains: search,
                mode: "insensitive" as const,
            }),
        };

        const [restaurants, total] = await prisma.$transaction([
            prisma.restaurant.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: [{ createdAt: "desc" }, { id: "asc" }],
            }),
            prisma.restaurant.count({ where }),
        ]);

        return {
            restaurants,
            total,
        };
    }

    public async updateStatus(id: string, data: updateRestaurantStatusDTO): Promise<Restaurant> {
        return await prisma.restaurant.update({
            where: { id },
            data: {
                isActive: data.isActive,
            },
        });
    }
    public async findActiveMembership(
        userId: string,
        restaurantId: string,
    ): Promise<RestaurantMembership | null> {
        return prisma.restaurantMembership.findUnique({
            where: {
                restaurantId_userId: {
                    restaurantId,
                    userId,
                },
                status: "ACTIVE",
            },
        });
    }
}
