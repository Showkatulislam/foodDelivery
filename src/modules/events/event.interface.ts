export interface DomainEvent<TPlayload = unknown> {
    eventId: string;
    eventType: string;
    occurredAt: Date;
    payload: TPlayload;
}
