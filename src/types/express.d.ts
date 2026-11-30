import type { RiderStatus, UserRole } from "../../generated/prisma/client.js";

declare global {
    namespace Express {
        interface UserPayload {
            sub: string;
            role: UserRole;
        }
        interface RiderPayload {
            id: string;
            status: RiderStatus;
        }

        interface Request {
            user?: UserPayload;
            rider?: RiderPayload;
        }
    }
}

export {};
