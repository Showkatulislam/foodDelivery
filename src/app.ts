import "./config/env.js";
import express, { type Express } from "express";
import { errorHandler } from "./middlewares/error.middleware.js";
import authRouter from "./modules/auth/auth.routes.js";
import { restaurantRouter } from "./modules/restaurant/restaurent.route.js";
import { notFound } from "./middlewares/not-found.middleware.js";
import orderRoutes from "./modules/order/orders.route.js";

export const app: Express = express();

app.use(express.json());

app.get("/test", (req, res) => {
    res.status(201).json({
        message: "I am from testing route",
    });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/restaurants", restaurantRouter);
app.use("/api/v1/orders", orderRoutes);

app.use(notFound);
app.use(errorHandler);
