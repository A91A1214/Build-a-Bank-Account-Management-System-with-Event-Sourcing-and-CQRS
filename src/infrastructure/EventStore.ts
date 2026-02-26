import { query } from '../utils/db';
import { DomainEvent } from '../domain/events';

export class EventStore {
    static async appendEvent(event: Omit<DomainEvent, 'eventId' | 'timestamp' | 'version'>): Promise<DomainEvent> {
        const sql = `
      INSERT INTO events (aggregate_id, aggregate_type, event_type, event_data, event_number)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING event_id as "eventId", aggregate_id as "aggregateId", aggregate_type as "aggregateType", 
                event_type as "eventType", event_data as "data", event_number as "eventNumber", 
                timestamp, version;
    `;
        const values = [
            event.aggregateId,
            event.aggregateType,
            event.eventType,
            event.data,
            event.eventNumber
        ];

        const result = await query(sql, values);
        return result.rows[0];
    }

    static async getEvents(aggregateId: string): Promise<DomainEvent[]> {
        const sql = `
      SELECT event_id as "eventId", aggregate_id as "aggregateId", aggregate_type as "aggregateType", 
             event_type as "eventType", event_data as "data", event_number as "eventNumber", 
             timestamp, version
      FROM events
      WHERE aggregate_id = $1
      ORDER BY event_number ASC;
    `;
        const result = await query(sql, [aggregateId]);
        return result.rows;
    }

    static async getEventsAfter(aggregateId: string, eventNumber: number): Promise<DomainEvent[]> {
        const sql = `
      SELECT event_id as "eventId", aggregate_id as "aggregateId", aggregate_type as "aggregateType", 
             event_type as "eventType", event_data as "data", event_number as "eventNumber", 
             timestamp, version
      FROM events
      WHERE aggregate_id = $1 AND event_number > $2
      ORDER BY event_number ASC;
    `;
        const result = await query(sql, [aggregateId, eventNumber]);
        return result.rows;
    }

    static async getTotalEventsCount(): Promise<number> {
        const result = await query('SELECT COUNT(*) FROM events');
        return parseInt(result.rows[0].count, 10);
    }
}
