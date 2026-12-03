import { randomUUID } from "node:crypto";
import type { User } from "../../generated/prisma/client.js";
import { prisma } from "../infrastructure/database/prisma.js";
import { tokenService } from "../modules/auth/token.service.js";

interface CreateAuthenticatedUserResult {
    user: User;
    accessToken: string;
}

export const createAuthenticatedUser = async (): Promise<CreateAuthenticatedUserResult> => {
    const user = await prisma.user.create({
        data: {
            email: `integration-${randomUUID()}@example.com`,
            passwordHash: "integration-test-password-hash",
            firstName: "Integration",
            lastName: "Tester",
        },
    });

    const accessToken = tokenService.generateAccessToken(user);

    return {
        user,
        accessToken,
    };
};
