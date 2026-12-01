import { prisma } from "../infrastructure/database/prisma.js";

export const cleanTestDatabase = async (): Promise<void> => {
    await prisma.$transaction([
        prisma.orderItem.deleteMany(),
        prisma.order.deleteMany(),
        prisma.menuItem.deleteMany(),
        prisma.menuCategory.deleteMany(),
        prisma.restaurantMembership.deleteMany(),
        prisma.restaurant.deleteMany(),
    ]);
};
