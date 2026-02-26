import { IProjection } from './IProjection';
import { DomainEvent, AccountCreatedData, MoneyDepositedData, MoneyWithdrawnData } from '../domain/events';
import { query } from '../utils/db';

export class AccountSummariesProjection implements IProjection {
    name = 'AccountSummaries';

    async handle(event: DomainEvent): Promise<void> {
        switch (event.eventType) {
            case 'AccountCreated':
                const createdData = event.data as AccountCreatedData;
                await query(
                    `INSERT INTO account_summaries (account_id, owner_name, balance, currency, status, version)
                     VALUES ($1, $2, $3, $4, $5, $6)
                     ON CONFLICT (account_id) DO NOTHING`,
                    [createdData.accountId, createdData.ownerName, createdData.initialBalance, createdData.currency, 'OPEN', event.eventNumber]
                );
                break;
            case 'MoneyDeposited':
                const depositedData = event.data as MoneyDepositedData;
                await query(
                    `UPDATE account_summaries 
                     SET balance = balance + $1, version = $2
                     WHERE account_id = $3`,
                    [depositedData.amount, event.eventNumber, event.aggregateId]
                );
                break;
            case 'MoneyWithdrawn':
                const withdrawnData = event.data as MoneyWithdrawnData;
                await query(
                    `UPDATE account_summaries 
                     SET balance = balance - $1, version = $2
                     WHERE account_id = $3`,
                    [withdrawnData.amount, event.eventNumber, event.aggregateId]
                );
                break;
            case 'AccountClosed':
                await query(
                    `UPDATE account_summaries 
                     SET status = $1, version = $2
                     WHERE account_id = $3`,
                    ['CLOSED', event.eventNumber, event.aggregateId]
                );
                break;
        }
    }

    async rebuild(): Promise<void> {
        await query('DELETE FROM account_summaries');
    }

    static async getLastProcessedEventNumber(): Promise<number> {
        const result = await query('SELECT MAX(version) as "last" FROM account_summaries');
        return parseInt(result.rows[0].last || '0', 10);
    }
}
