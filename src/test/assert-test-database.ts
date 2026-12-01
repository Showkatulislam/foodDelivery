import { AppError } from "../shared/errors/app-error.js";

export const assertTestDatabase = (): void => {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
        throw new AppError("Test database URL is missing.", 500, "TEST_DATABASE_URL_MISSING");
    }

    let databaseName: string;

    try {
        databaseName = new URL(databaseUrl).pathname.slice(1);
    } catch {
        throw new AppError("Test database URL is invalid.", 500, "INVALID_TEST_DATABASE_URL");
    }

    if (databaseName !== "food_delivery_test") {
        throw new AppError(
            "Integration tests can only run against food_delivery_test.",
            500,
            "UNSAFE_TEST_DATABASE",
        );
    }
};
