import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../app.js";
import { prisma } from "../../infrastructure/database/prisma.js";
import { createAuthenticatedUser } from "../../test/create-authenticated-user.js";

describe("Restaurant API Integration Tests", () => {
    it("should connect to the test database", async () => {
        const result = await prisma.$queryRaw<Array<{ database_name: string }>>`
            SELECT current_database() AS database_name
        `;

        expect(result[0]?.database_name).toBe("food_delivery_test");
    });

    it("should return 200 and a restaurant list", async () => {
        const response = await request(app)
            .get("/api/v1/restaurants")
            .query({
                page: 1,
                limit: 10,
            })
            .expect(200);

        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toBeInstanceOf(Array);
    });

    it("should apply default pagination when query parameters are omitted", async () => {
        const response = await request(app).get("/api/v1/restaurants").expect(200);

        expect(response.body).toHaveProperty("success", true);

        expect(response.body.meta).toMatchObject({
            page: 1,
            limit: 10,
        });

        expect(response.body.data).toBeInstanceOf(Array);
    });
    it("should create a restaurant for an authenticated user", async () => {
        const { user, accessToken } = await createAuthenticatedUser();

        const restaurantData = {
            name: "Integration Test Restaurant",
            address: "123 Integration Street",
            description: "Restaurant created during integration testing",
            phone: "+8801700000000",
        };

        const response = await request(app)
            .post("/api/v1/restaurants")
            .set("Authorization", `Bearer ${accessToken}`)
            .send(restaurantData)
            .expect(201);

        expect(response.body).toHaveProperty("success", true);

        const restaurant = await prisma.restaurant.findFirst({
            where: {
                name: restaurantData.name,
            },
            include: {
                memberships: true,
            },
        });

        expect(restaurant).not.toBeNull();
        expect(restaurant?.name).toBe(restaurantData.name);

        expect(restaurant?.memberships).toHaveLength(1);
        expect(restaurant?.memberships[0]?.userId).toBe(user.id);
        expect(restaurant?.memberships[0]?.role).toBe("OWNER");
        expect(restaurant?.memberships[0]?.status).toBe("ACTIVE");
    });
});

afterAll(async () => {
    await prisma.$disconnect();
});
