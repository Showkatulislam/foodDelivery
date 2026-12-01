import dotenv from "dotenv";
import { envSchema } from "./envSchema.js";

dotenv.config({
    path: process.env.NODE_ENV === "test" ? ".env.test" : ".env",
});

const parseEnv = envSchema.safeParse(process.env);

if (!parseEnv.success) {
    console.error("Invalid environment configuration:");

    console.error(
        parseEnv.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
        })),
    );

    throw new Error("Environment validation failed");
}

export const env = parseEnv.data;
