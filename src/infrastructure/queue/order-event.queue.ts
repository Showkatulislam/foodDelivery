import { Queue } from "bullmq";
import { redis } from "../redis/redis.js";

export const orderEventQueue = new Queue("order-events", {
    connection: redis,
});
