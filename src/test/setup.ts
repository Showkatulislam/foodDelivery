import dotenv from "dotenv";
import { assertTestDatabase } from "./assert-test-database.js";

const result = dotenv.config({
    path: ".env.test",
    override: true,
});

if (result.error) {
    throw new Error("Unable to load .env.test");
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing from .env.test");
}

const databaseName = new URL(databaseUrl).pathname.slice(1);

if (databaseName !== "food_delivery_test") {
    throw new Error(`Unsafe integration test database: ${databaseName}`);
}

assertTestDatabase();
