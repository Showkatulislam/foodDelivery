import type z from "zod";
import type { createOrderSchema, orderListQuerySchema } from "../validators/create-order.schema.js";

export type createOrderDTO = z.infer<typeof createOrderSchema>;

export type createOrderItemDTO = createOrderDTO["items"][number];

export type OrderListQueryDTO = z.infer<typeof orderListQuerySchema>;
