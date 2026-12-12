import type { OutboxEvent } from "../../../generated/prisma/client.js";
import { orderEventQueue } from "../../infrastructure/queue/order-event.queue.js";
import type { IOutboxRepository } from "./outbox.repository.interface.js";
import { outboxRepository } from "./outbox.repository.js";

export class OutboxService {
    constructor(private readonly outboxRepository: IOutboxRepository) {}

    public async publishEvent(event: OutboxEvent, workerId: string): Promise<void> {
        try {
            await orderEventQueue.add(event.eventType, event.payload, {
                jobId: event.id,
            });
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : "Unknown queue publishing error";

            await this.outboxRepository.scheduleRetry({
                eventId: event.id,
                workerId,
                errorMessage,
                nextAttemptAt: new Date(Date.now() + 5000),
            });

            return;
        }

        await this.outboxRepository.markAsPublished(event.id, workerId);
    }
    public async publishPendingEvents(workerId: string, batchSize: number): Promise<void> {
        const staleLockBefore = new Date(Date.now() - 5 * 60 * 1000);

        const events = await this.outboxRepository.claimPendingEvents({
            batchSize,
            workerId,
            staleLockBefore,
        });

        await Promise.allSettled(events.map((event) => this.publishEvent(event, workerId)));
    }
}

export const outboxService = new OutboxService(outboxRepository);
