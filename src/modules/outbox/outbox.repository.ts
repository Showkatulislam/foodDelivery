import type { OutboxEvent } from "../../../generated/prisma/client.js";
import { prisma } from "../../infrastructure/database/prisma.js";
import { AppError } from "../../shared/errors/app-error.js";
import type {
    ClaimOutboxEventInput,
    IOutboxRepository,
    ScheduleOutboxRetryInput,
} from "./outbox.repository.interface.js";

class OutboxRepository implements IOutboxRepository {
    public async claimPendingEvents(input: ClaimOutboxEventInput): Promise<OutboxEvent[]> {
        return prisma.$transaction(async (tx) => {
            const events = await tx.$queryRaw<OutboxEvent[]>`
SELECT *
            FROM outbox_events
            WHERE
                (
                    status = 'PENDING'
                    AND "nextAttemptAt" <= NOW()
                )
                OR
                (
                    status = 'PROCESSING'
                    AND "lockedAt" <= ${input.staleLockBefore}
                )
            ORDER BY "createdAt" ASC
            LIMIT ${input.batchSize}
            FOR UPDATE SKIP LOCKED
            `;
            if (events.length === 0) {
                return [];
            }

            const eventIds = events.map((event) => event.id);

            await tx.outboxEvent.updateMany({
                where: {
                    id: {
                        in: eventIds,
                    },
                },
                data: {
                    status: "PROCESSING",
                    lockedAt: new Date(),
                    lockedBy: input.workerId,
                },
            });

            return events.map((event) => ({
                ...event,
                status: "PROCESSING",
                lockedAt: new Date(),
                lockedBy: input.workerId,
            }));
        });
    }

    public async markAsPublished(eventId: string, workerId: string): Promise<void> {
        const result = await prisma.outboxEvent.updateMany({
            where: {
                id: eventId,
                status: "PROCESSING",
                lockedBy: workerId,
            },
            data: {
                status: "PROCESSING",
                publishedAt: new Date(),
                lockedAt: null,
                lockedBy: null,
            },
        });
        if (result.count === 0) {
            throw new AppError(
                `Outbox event ${eventId} is no longer owned by worker ${workerId}.`,
                404,
                "",
            );
        }
    }
    public async scheduleRetry(input: ScheduleOutboxRetryInput): Promise<void> {
        const result = await prisma.outboxEvent.updateMany({
            where: {
                id: input.eventId,
                status: "PROCESSING",
                lockedBy: input.workerId,
            },
            data: {
                status: "PENDING",
                attempts: {
                    increment: 1,
                },
                lastError: input.errorMessage,
                nextAttemptAt: input.nextAttemptAt,
                lockedAt: null,
                lockedBy: null,
            },
        });

        if (result.count === 0) {
            throw new AppError(
                "Outbox event is no longer owned by this publisher.",
                409,
                "OUTBOX_EVENT_LOCK_LOST",
            );
        }
    }
}

export const outboxRepository = new OutboxRepository();
