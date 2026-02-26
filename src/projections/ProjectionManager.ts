import { query } from '../utils/db';
import { DomainEvent } from '../domain/events';
import { AccountSummariesProjection } from './AccountSummariesProjection';
import { TransactionHistoryProjection } from './TransactionHistoryProjection';
import { EventStore } from '../infrastructure/EventStore';

export class ProjectionManager {
    private static accountSummaries = new AccountSummariesProjection();
    private static transactionHistory = new TransactionHistoryProjection();

    static async handleEvent(event: DomainEvent): Promise<void> {
        await this.accountSummaries.handle(event);
        await query('UPDATE projection_status SET last_processed_event_number = $1 WHERE name = $2', [event.eventNumber, 'AccountSummaries']);

        await this.transactionHistory.handle(event);
        await query('UPDATE projection_status SET last_processed_event_number = $1 WHERE name = $2', [event.eventNumber, 'TransactionHistory']);
    }

    static async rebuild(): Promise<void> {
        await this.accountSummaries.rebuild();
        await this.transactionHistory.rebuild();
        await query('UPDATE projection_status SET last_processed_event_number = 0');

        const result = await query('SELECT * FROM events ORDER BY timestamp ASC, event_number ASC');
        for (const row of result.rows) {
            const event: DomainEvent = {
                eventId: row.event_id,
                aggregateId: row.aggregate_id,
                aggregateType: row.aggregate_type,
                eventType: row.event_type,
                data: row.event_data,
                eventNumber: row.event_number,
                timestamp: row.timestamp,
                version: row.version
            };
            await this.handleEvent(event);
        }
    }

    static async getStatus(): Promise<any> {
        const totalEvents = await EventStore.getTotalEventsCount();
        const statusRes = await query('SELECT * FROM projection_status');

        const projections = statusRes.rows.map((row: any) => ({
            name: row.name,
            lastProcessedEventNumberGlobal: row.last_processed_event_number,
            lag: Math.max(0, totalEvents - row.last_processed_event_number)
        }));

        return {
            totalEventsInStore: totalEvents,
            projections: projections
        };
    }
}
