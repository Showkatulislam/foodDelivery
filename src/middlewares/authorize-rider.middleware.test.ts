import { describe, it, expect, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import { authorizeRider } from "./authorize-rider.middleware.js";
import type { IRiderRepository } from "../modules/delivery/rider/rider.repository.interface.js";
import type { Rider } from "../../generated/prisma/client.js";
import { expectNextError } from "./test-utils.js";

describe("authorizeRider middleware", () => {
    const createRider = (overrides: Partial<Rider> = {}): Rider => ({
        id: "rider-1",
        userId: "user-1",
        status: "AVAILABLE",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...overrides,
    });

    const createRequest = (userId?: string): Request => {
        return {
            user: userId ? { sub: userId, role: "CUSTOMER" } : undefined,
        } as Request;
    };

    const createNext = (): NextFunction => vi.fn();

    const createRepository = (): IRiderRepository => ({
        findByUserId: vi.fn(),
    });

    it("should reject a request without an authenticated user", async () => {
        const repository = createRepository();
        const middleware = authorizeRider(repository);
        const req = createRequest();
        const next = createNext();

        await middleware(req, {} as Response, next);

        const error = expectNextError(next);

        expect(error).toMatchObject({
            statusCode: 401,
            errorCode: "AUTHENTICATION_REQUIRED",
        });

        expect(repository.findByUserId).not.toHaveBeenCalled();
    });

    it("should reject a user without a Rider profile", async () => {
        const repository = createRepository();

        vi.mocked(repository.findByUserId).mockResolvedValue(null);

        const middleware = authorizeRider(repository);
        const req = createRequest("user-1");
        const next = createNext();

        await middleware(req, {} as Response, next);

        const error = expectNextError(next);

        expect(error).toMatchObject({
            statusCode: 403,
            errorCode: "RIDER_ACCESS_DENIED",
        });
    });

    it("should reject an inactive Rider", async () => {
        const repository = createRepository();

        vi.mocked(repository.findByUserId).mockResolvedValue(createRider({ isActive: false }));

        const middleware = authorizeRider(repository);
        const req = createRequest("user-1");
        const next = createNext();

        await middleware(req, {} as Response, next);

        const error = expectNextError(next);

        expect(error).toMatchObject({
            statusCode: 403,
            errorCode: "RIDER_ACCESS_DENIED",
        });
    });

    it("should reject a suspended Rider", async () => {
        const repository = createRepository();

        vi.mocked(repository.findByUserId).mockResolvedValue(createRider({ status: "SUSPENDED" }));

        const middleware = authorizeRider(repository);
        const req = createRequest("user-1");
        const next = createNext();

        await middleware(req, {} as Response, next);

        const error = expectNextError(next);

        expect(error).toMatchObject({
            statusCode: 403,
            errorCode: "RIDER_ACCESS_DENIED",
        });
    });

    it("should allow an eligible Rider", async () => {
        const repository = createRepository();

        vi.mocked(repository.findByUserId).mockResolvedValue(createRider());

        const middleware = authorizeRider(repository);
        const req = createRequest("user-1");
        const next = createNext();

        await middleware(req, {} as Response, next);

        expect(next).toHaveBeenCalledOnce();
        expect(next).toHaveBeenCalledWith();

        expect(req.rider).toEqual({
            id: "rider-1",
            status: "AVAILABLE",
        });
    });
});
