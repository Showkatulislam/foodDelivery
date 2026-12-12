import type { OutboxEvent } from "../../../generated/prisma/client.js";

export interface ClaimOutboxEventInput {
    batchSize: number;
    workerId: string;
    staleLockBefore: Date;
}

export interface ScheduleOutboxRetryInput {
    eventId: string;
    workerId: string;
    errorMessage: string;
    nextAttemptAt: Date;
}

export interface IOutboxRepository {
    claimPendingEvents(input: ClaimOutboxEventInput): Promise<OutboxEvent[]>;

    markAsPublished(eventId: string, workerId: string): Promise<void>;

    scheduleRetry(input: ScheduleOutboxRetryInput): Promise<void>;
}
