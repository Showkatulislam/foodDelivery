import { expect, vi } from "vitest";
import type { NextFunction } from "express";

export const expectNextError = (next: NextFunction): unknown => {
    const mockNext = vi.mocked(next);

    expect(mockNext).toHaveBeenCalledOnce();

    const call = mockNext.mock.calls[0];

    if (!call || !call[0]) {
        throw new Error("Expected next() to be called with an error.");
    }

    return call[0];
};
