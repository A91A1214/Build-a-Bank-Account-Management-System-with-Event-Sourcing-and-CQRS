import { query } from '../utils/db';

export interface Snapshot {
    snapshotId: string;
    aggregateId: string;
    snapshotData: any;
    lastEventNumber: number;
    createdAt: Date;
}

export class SnapshotStore {
    static async saveSnapshot(aggregateId: string, data: any, lastEventNumber: number): Promise<void> {
        const sql = `
            INSERT INTO snapshots (aggregate_id, snapshot_data, last_event_number)
            VALUES ($1, $2, $3)
            ON CONFLICT (aggregate_id) DO UPDATE
            SET snapshot_data = EXCLUDED.snapshot_data,
                last_event_number = EXCLUDED.last_event_number,
                created_at = NOW();
        `;
        await query(sql, [aggregateId, data, lastEventNumber]);
    }

    static async getSnapshot(aggregateId: string): Promise<Snapshot | null> {
        const sql = `
            SELECT snapshot_id as "snapshotId", aggregate_id as "aggregateId", 
                   snapshot_data as "snapshotData", last_event_number as "lastEventNumber", 
                   created_at as "createdAt"
            FROM snapshots
            WHERE aggregate_id = $1;
        `;
        const result = await query(sql, [aggregateId]);
        return result.rows[0] || null;
    }
}
