import { prisma } from "../../infrastructure/database/prisma.js";
import { RiderRepository } from "./rider/rider.repository.js";

import { DeliveryAssignmentRepository } from "./delivery-assignment/delivery-assignment.repository.js";
import { authorizeRider } from "../../middlewares/authorize-rider.middleware.js";
import { authorizeRiderDelivery } from "../../middlewares/authorize-rider-delivery.middleware.js";

export const riderRepository = new RiderRepository(prisma);
export const deliveryAssignmentRepository = new DeliveryAssignmentRepository(prisma);

export const authorizeRiderMiddleware = authorizeRider(riderRepository);

export const authorizeRiderDeliveryMiddleware = authorizeRiderDelivery(
    deliveryAssignmentRepository,
);
