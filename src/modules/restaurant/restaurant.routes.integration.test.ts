import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../app.js";
import { prisma } from "../../infrastructure/database/prisma.js";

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
});

afterAll(async () => {
    await prisma.$disconnect();
});
