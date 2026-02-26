import { IProjection } from './IProjection';
import { DomainEvent, MoneyDepositedData, MoneyWithdrawnData, AccountCreatedData } from '../domain/events';
import { query } from '../utils/db';

export class TransactionHistoryProjection implements IProjection {
    name = 'TransactionHistory';

    async handle(event: DomainEvent): Promise<void> {
        let sql = '';
        let params: any[] = [];

        switch (event.eventType) {
            case 'AccountCreated':
                const createdData = event.data as AccountCreatedData;
                sql = `INSERT INTO transaction_history (transaction_id, account_id, type, amount, description, timestamp)
                       VALUES ($1, $2, $3, $4, $5, $6)
                       ON CONFLICT (transaction_id) DO NOTHING`;
                params = [`initial-${createdData.accountId}`, createdData.accountId, 'INITIAL', createdData.initialBalance, 'Initial balance', event.timestamp];
                break;
            case 'MoneyDeposited':
                const depositedData = event.data as MoneyDepositedData;
                sql = `INSERT INTO transaction_history (transaction_id, account_id, type, amount, description, timestamp)
                       VALUES ($1, $2, $3, $4, $5, $6)
                       ON CONFLICT (transaction_id) DO NOTHING`;
                params = [depositedData.transactionId, event.aggregateId, 'DEPOSIT', depositedData.amount, depositedData.description, event.timestamp];
                break;
            case 'MoneyWithdrawn':
                const withdrawnData = event.data as MoneyWithdrawnData;
                sql = `INSERT INTO transaction_history (transaction_id, account_id, type, amount, description, timestamp)
                       VALUES ($1, $2, $3, $4, $5, $6)
                       ON CONFLICT (transaction_id) DO NOTHING`;
                params = [withdrawnData.transactionId, event.aggregateId, 'WITHDRAWAL', withdrawnData.amount, withdrawnData.description, event.timestamp];
                break;
        }

        if (sql) {
            await query(sql, params);
        }
    }

    async rebuild(): Promise<void> {
        await query('DELETE FROM transaction_history');
    }

    static async getLastProcessedEventNumber(): Promise<number> {
        // Since we don't have a version/event_number column in transaction_history, 
        // we might need a separate table to track projection progress or just query the event store.
        // For simplicity in this requirement, we'll assume we can use the count or timestamp if needed, 
        // but the status endpoint requires lastProcessedEventNumberGlobal.
        // Let's add a tracking mechanism or just query the max event number from events for currently processed ones.
        return 0; // Simplified for now, will refine in ProjectionManager
    }
}
