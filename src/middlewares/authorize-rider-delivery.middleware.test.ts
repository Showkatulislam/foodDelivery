import { describe, it, expect, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import { authorizeRiderDelivery } from "./authorize-rider-delivery.middleware.js";
import type { IDeliveryAssignmentRepository } from "../modules/delivery/delivery-assignment/delivery-assignment.repository.interface.js";
import type { DeliveryAssignment } from "../../generated/prisma/client.js";
import { expectNextError } from "./test-utils.js";

describe("authorizeRiderDelivery middleware", () => {
    const createAssignment = (overrides: Partial<DeliveryAssignment> = {}): DeliveryAssignment => ({
        id: "assignment-1",
        riderId: "rider-1",
        deliveryId: "delivery-1",
        status: "ASSIGNED",
        assignedAt: new Date(),
        acceptedAt: null,
        rejectedAt: null,
        completedAt: null,
        cancelledAt: null,
        reason: null,
        ...overrides,
    });

    const createRequest = (rider?: Request["rider"], deliveryId?: string): Request => {
        return {
            rider,
            params: deliveryId ? { deliveryId } : {},
        } as Request;
    };

    const createNext = (): NextFunction => vi.fn();

    const createRepository = (): IDeliveryAssignmentRepository => ({
        findActiveAssignment: vi.fn(),
    });

    it("should reject a request without Rider authorization", async () => {
        const repository = createRepository();
        const middleware = authorizeRiderDelivery(repository);
        const req = createRequest();
        const next = createNext();

        await middleware(req, {} as Response, next);

        const error = expectNextError(next);

        expect(error).toMatchObject({
            statusCode: 403,
            errorCode: "RIDER_ACCESS_DENIED",
        });

        expect(repository.findActiveAssignment).not.toHaveBeenCalled();
    });

    it("should reject a request without a delivery ID", async () => {
        const repository = createRepository();
        const middleware = authorizeRiderDelivery(repository);

        const req = createRequest({
            id: "rider-1",
            status: "AVAILABLE",
        });

        const next = createNext();

        await middleware(req, {} as Response, next);

        expect(next).toHaveBeenCalledOnce();

        const error = expectNextError(next);

        expect(error).toMatchObject({
            statusCode: 400,
            errorCode: "DELIVERY_ID_REQUIRED",
        });

        expect(repository.findActiveAssignment).not.toHaveBeenCalled();
    });

    it("should reject a Rider without an active assignment", async () => {
        const repository = createRepository();

        vi.mocked(repository.findActiveAssignment).mockResolvedValue(null);

        const middleware = authorizeRiderDelivery(repository);

        const req = createRequest(
            {
                id: "rider-1",
                status: "AVAILABLE",
            },
            "delivery-1",
        );

        const next = createNext();

        await middleware(req, {} as Response, next);

        expect(next).toHaveBeenCalledOnce();

        const error = expectNextError(next);

        expect(error).toMatchObject({
            statusCode: 403,
            errorCode: "DELIVERY_ACCESS_DENIED",
        });

        expect(repository.findActiveAssignment).toHaveBeenCalledWith("rider-1", "delivery-1");
    });

    it("should allow a Rider with an active assignment", async () => {
        const repository = createRepository();

        vi.mocked(repository.findActiveAssignment).mockResolvedValue(createAssignment());

        const middleware = authorizeRiderDelivery(repository);

        const req = createRequest(
            {
                id: "rider-1",
                status: "AVAILABLE",
            },
            "delivery-1",
        );

        const next = createNext();

        await middleware(req, {} as Response, next);

        expect(repository.findActiveAssignment).toHaveBeenCalledWith("rider-1", "delivery-1");

        expect(next).toHaveBeenCalledOnce();
        expect(next).toHaveBeenCalledWith();
    });

    it("should forward repository errors to the error handler", async () => {
        const repository = createRepository();

        const databaseError = new Error("Database connection failed.");

        vi.mocked(repository.findActiveAssignment).mockRejectedValue(databaseError);

        const middleware = authorizeRiderDelivery(repository);

        const req = createRequest(
            {
                id: "rider-1",
                status: "AVAILABLE",
            },
            "delivery-1",
        );

        const next = createNext();

        await middleware(req, {} as Response, next);

        expect(next).toHaveBeenCalledWith(databaseError);
    });
});
