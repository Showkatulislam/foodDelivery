export interface DomainEvent<TPlayload = unknown> {
    eventId: string;
    eventType: string;
    occurredAt: Date;
    payload: TPlayload;
}
// interface OrderPlacedEvent {
//     eventId: string;
//     eventType: "OrderPlaced";
//     occurredAt: Date;
//     payload: {
//         orderId: string;
//         customerId: string;
//         restaurantId: string;
//         totalAmount: number;
//     };
// }
