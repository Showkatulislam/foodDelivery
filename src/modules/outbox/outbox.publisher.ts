import { randomUUID } from "node:crypto";

import { outboxService } from "./outbox.service.js";

export class OutboxPublisher {
    private readonly workerId: string = randomUUID();

    private isRunning: boolean = false;

    public async start(): Promise<void> {
        if (this.isRunning) {
            return;
        }

        this.isRunning = true;

        console.log("Outbox publisher started.");

        while (this.isRunning) {
            try {
                await outboxService.publishPendingEvents(this.workerId, 10);
            } catch (error) {
                console.error("Outbox publisher failed:", error);
            }

            if (this.isRunning) {
                await this.delay(5000);
            }
        }

        console.log("Outbox publisher stopped.");
    }

    public stop(): void {
        this.isRunning = false;
    }

    private delay(milliseconds: number): Promise<void> {
        return new Promise((resolve) => {
            setTimeout(resolve, milliseconds);
        });
    }
}

export const outboxPublisher = new OutboxPublisher();
